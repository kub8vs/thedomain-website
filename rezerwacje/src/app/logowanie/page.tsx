import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Logowanie · Rezerwacje The Domain" };

export default function Page() {
  return (
    <main className="narrow" style={{ padding: "28px 20px 80px" }}>
      <Logo />
      <h1 style={{ fontSize: 48, margin: "48px 0 28px" }}>Panel <em>firmy</em></h1>
      <LoginForm />
      <p className="mute" style={{ marginTop: 20, fontSize: 14 }}>Nie masz konta? <a href="/start">Załóż za darmo</a></p>
    </main>
  );
}
