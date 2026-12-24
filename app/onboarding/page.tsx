import { redirect } from "next/navigation";

// O Cliste é exclusivo para barbearias: não há mais escolha de nicho.
export default function OnboardingPage() {
  redirect("/dashboard");
}
