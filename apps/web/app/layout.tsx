import "./style.css";
export const metadata = {
  title: "BarberGo · Reserva tu corte",
  description:
    "Barberías, turnos y productos de cuidado personal en República Dominicana.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-DO">
      <body>{children}</body>
    </html>
  );
}
