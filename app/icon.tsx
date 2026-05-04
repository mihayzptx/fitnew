import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          borderRadius: "24%",
          background: "linear-gradient(135deg, #f97316 0%, #fb7185 100%)",
          boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.18)"
        }}
      />
    ),
    size
  );
}
