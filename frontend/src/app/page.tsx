import Image from "next/image";
import { redirect } from "next/navigation";

export default function Home() {
  // langsung redirect ke dashboard (app router)
  redirect("/dashboard");
}
