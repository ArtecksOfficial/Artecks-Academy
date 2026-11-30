"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div
          style={{
            minHeight: "100vh",
            background: "#0E1E3A",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div style={{ textAlign: "center", maxWidth: "28rem" }}>
            <div
              style={{
                fontSize: "4rem",
                fontWeight: 800,
                color: "#C49A4A",
                marginBottom: "1rem",
              }}
            >
              Oops
            </div>
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "#fff",
                marginBottom: "0.5rem",
              }}
            >
              Something went wrong
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.5)",
                fontSize: "0.875rem",
                marginBottom: "2rem",
                lineHeight: 1.6,
              }}
            >
              An unexpected error occurred. Please try again.
              <br />
              發生了意外錯誤，請重新嘗試。
            </p>
            <button
              onClick={reset}
              style={{
                background: "#C49A4A",
                color: "#0E1E3A",
                fontWeight: 600,
                padding: "0.75rem 1.5rem",
                borderRadius: "0.75rem",
                border: "none",
                cursor: "pointer",
                fontSize: "0.875rem",
              }}
            >
              Try again · 重試
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
