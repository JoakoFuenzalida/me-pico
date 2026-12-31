/** For tests: an EXIF segment with a date and a GPS tag, to insert after a JPEG's first two bytes. */
export function exifSegment(date: string, little = true): Uint8Array {
  const tiff = new DataView(new ArrayBuffer(94));
  const u16 = (at: number, value: number) => {
    tiff.setUint16(at, value, little);
  };
  const u32 = (at: number, value: number) => {
    tiff.setUint32(at, value, little);
  };
  const entry = (
    at: number,
    tag: number,
    type: number,
    count: number,
    value: number,
  ) => {
    u16(at, tag);
    u16(at + 2, type);
    u32(at + 4, count);
    u32(at + 8, value);
  };

  tiff.setUint16(0, little ? 0x4949 : 0x4d4d);
  u16(2, 42);
  u32(4, 8);
  u16(8, 2);
  entry(10, 0x8769, 4, 1, 38);
  entry(22, 0x8825, 4, 1, 56);
  u16(38, 1);
  entry(40, 0x9003, 2, 20, 74);
  u16(56, 1);
  entry(58, 0x0000, 1, 4, 0x02020000);
  const bytes = new Uint8Array(tiff.buffer);
  for (let i = 0; i < date.length; i++) bytes[74 + i] = date.charCodeAt(i);

  const segment = new Uint8Array(10 + bytes.length);
  segment.set([0xff, 0xe1, 0, 8 + bytes.length, 0x45, 0x78, 0x69, 0x66, 0, 0]);
  segment.set(bytes, 10);
  return segment;
}
