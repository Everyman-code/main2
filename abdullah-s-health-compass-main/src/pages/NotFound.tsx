import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";

const NotFound = () => (
  <div className="min-h-screen flex flex-col">
    <main className="flex-1 flex flex-col items-center justify-center px-5 text-center">
      <Logo size={56} />
      <h1 className="text-6xl font-extrabold mt-6 mb-2">404</h1>
      <p className="text-muted-foreground mb-6">This page doesn't exist.</p>
      <Link to="/" className="gradient-button text-white px-6 py-3 rounded-xl font-semibold">
        Back home
      </Link>
    </main>
    <Footer />
  </div>
);

export default NotFound;
