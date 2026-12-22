import "@/styles/a4-print.css";

export const metadata = {
  title: "Print Invoice — Demo Trading Co.",
};

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      id="print-root"
      style={{
        width: "100%",
        minHeight: "100vh",
        margin: 0,
        padding: 0,
        background: "white",
        display: "block",
      }}
    >
      {children}
    </div>
  );
}
