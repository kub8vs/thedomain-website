import { Logo } from "@/components/Logo";
import { SignupForm } from "@/components/AuthForms";
import { TEMPLATES } from "@/lib/templates";

export const metadata = { title: "Załóż rezerwacje online · The Domain" };

export default function Page() {
  return (
    <main className="narrow" style={{ padding: "28px 20px 80px" }}>
      <Logo />
      <h1 style={{ fontSize: "clamp(36px,7vw,56px)", margin: "40px 0 12px" }}>Rezerwacje online <em>w 5 minut.</em></h1>
      <p className="mute" style={{ marginBottom: 36 }}>Wybierz branżę, a gotowe usługi, ceny i godziny ustawimy za Ciebie. Wszystko zmienisz później jednym kliknięciem.</p>
      <SignupForm templates={TEMPLATES.map(({ id, label, hint }) => ({ id, label, hint }))} />
      <p className="mute" style={{ marginTop: 20, fontSize: 14 }}>Masz już konto? <a href="/logowanie">Zaloguj się</a></p>
    </main>
  );
}
