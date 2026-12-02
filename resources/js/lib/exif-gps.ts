export interface GpsCoordinates {
    latitude: number;
    longitude: number;
}

/**
 * Extract decimal GPS coordinates from a JPEG image's EXIF APP1 header in the browser.
 * Returns null for non-JPEG files or images without GPS EXIF tags.
 */
export async function extractGpsFromImage(file: File): Promise<GpsCoordinates | null> {
    try {
        const headerSize = Math.min(file.size, 256 * 1024);
        const buffer = await file.slice(0, headerSize).arrayBuffer();
        const view = new DataView(buffer);

        // JPEG files start with SOI marker 0xFFD8
        if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) {
            return null;
        }

        let offset = 2;
        while (offset + 4 <= view.byteLength) {
            if (view.getUint8(offset) !== 0xff) {
                break;
            }

            const marker = view.getUint8(offset + 1);

            // SOS (0xDA) or EOI (0xD9) marks end of metadata headers
            if (marker === 0xda || marker === 0xd9) {
                break;
            }

            // Standalone markers without length
            if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
                offset += 2;
                continue;
            }

            const segmentLength = view.getUint16(offset + 2, false);
            if (segmentLength < 2 || offset + 2 + segmentLength > view.byteLength) {
                break;
            }

            // APP1 marker (0xE1) with "Exif\0\0"
            if (
                marker === 0xe1 &&
                segmentLength >= 14 &&
                view.getUint32(offset + 4, false) === 0x45786966 &&
                view.getUint16(offset + 8, false) === 0x0000
            ) {
                const tiffStart = offset + 10;
                const gps = parseTiffForGps(view, tiffStart);
                if (gps) {
                    return gps;
                }
            }

            offset += 2 + segmentLength;
        }

        return null;
    } catch {
        return null;
    }
}

function parseTiffForGps(view: DataView, tiffStart: number): GpsCoordinates | null {
    if (tiffStart + 8 > view.byteLength) {
        return null;
    }

    const byteOrder = view.getUint16(tiffStart, false);
    const littleEndian = byteOrder === 0x4949; // "II" vs "MM" (0x4D4D)
    if (!littleEndian && byteOrder !== 0x4d4d) {
        return null;
    }

    if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) {
        return null;
    }

    const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
    const ifd0Start = tiffStart + ifd0Offset;
    if (ifd0Start + 2 > view.byteLength) {
        return null;
    }

    const entryCount = view.getUint16(ifd0Start, littleEndian);
    let gpsIfdOffset: number | null = null;

    for (let i = 0; i < entryCount; i++) {
        const entryOffset = ifd0Start + 2 + i * 12;
        if (entryOffset + 12 > view.byteLength) {
            break;
        }

        const tag = view.getUint16(entryOffset, littleEndian);
        if (tag === 0x8825) {
            gpsIfdOffset = view.getUint32(entryOffset + 8, littleEndian);
            break;
        }
    }

    if (gpsIfdOffset === null) {
        return null;
    }

    const gpsIfdStart = tiffStart + gpsIfdOffset;
    if (gpsIfdStart + 2 > view.byteLength) {
        return null;
    }

    const gpsEntryCount = view.getUint16(gpsIfdStart, littleEndian);

    let latRef = 'N';
    let lonRef = 'E';
    let latValues: number[] | null = null;
    let lonValues: number[] | null = null;

    for (let i = 0; i < gpsEntryCount; i++) {
        const entryOffset = gpsIfdStart + 2 + i * 12;
        if (entryOffset + 12 > view.byteLength) {
            break;
        }

        const tag = view.getUint16(entryOffset, littleEndian);
        const type = view.getUint16(entryOffset + 2, littleEndian);
        const count = view.getUint32(entryOffset + 4, littleEndian);

        if (tag === 0x0001 && type === 2 && count >= 1) {
            const charCode = view.getUint8(entryOffset + 8);
            if (charCode > 0) {
                latRef = String.fromCharCode(charCode).toUpperCase();
            }
        } else if (tag === 0x0003 && type === 2 && count >= 1) {
            const charCode = view.getUint8(entryOffset + 8);
            if (charCode > 0) {
                lonRef = String.fromCharCode(charCode).toUpperCase();
            }
        } else if (tag === 0x0002 && (type === 5 || type === 10) && count >= 3) {
            const valueOffset = tiffStart + view.getUint32(entryOffset + 8, littleEndian);
            latValues = readRationals(view, valueOffset, 3, littleEndian, type === 10);
        } else if (tag === 0x0004 && (type === 5 || type === 10) && count >= 3) {
            const valueOffset = tiffStart + view.getUint32(entryOffset + 8, littleEndian);
            lonValues = readRationals(view, valueOffset, 3, littleEndian, type === 10);
        }
    }

    if (!latValues || !lonValues) {
        return null;
    }

    let latitude = latValues[0] + latValues[1] / 60 + latValues[2] / 3600;
    let longitude = lonValues[0] + lonValues[1] / 60 + lonValues[2] / 3600;

    if (latRef === 'S') latitude *= -1;
    if (lonRef === 'W') longitude *= -1;

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        return null;
    }

    return {
        latitude: Number(latitude.toFixed(6)),
        longitude: Number(longitude.toFixed(6)),
    };
}

function readRationals(
    view: DataView,
    offset: number,
    count: number,
    littleEndian: boolean,
    signed: boolean,
): number[] | null {
    if (offset < 0 || offset + count * 8 > view.byteLength) {
        return null;
    }

    const values: number[] = [];
    for (let i = 0; i < count; i++) {
        const pos = offset + i * 8;
        const numerator = signed ? view.getInt32(pos, littleEndian) : view.getUint32(pos, littleEndian);
        const denominator = signed ? view.getInt32(pos + 4, littleEndian) : view.getUint32(pos + 4, littleEndian);

        if (denominator === 0) {
            return null;
        }

        values.push(numerator / denominator);
    }

    return values;
}
