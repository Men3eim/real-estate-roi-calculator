import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { Calculator } from "./components/Calculator";
import { CalculationsList } from "./components/CalculationsList";
import { useState } from "react";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <div className="flex items-center gap-3">
          <div className="text-2xl font-bold text-red-600">RE/MAX</div>
          <div className="text-xl font-semibold text-blue-600">CBS</div>
        </div>
        <SignOutButton />
      </header>
      <main className="flex-1 p-4">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const [activeView, setActiveView] = useState<"calculator" | "history">("calculator");

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          <span className="text-red-600">RE/MAX</span> <span className="text-blue-600">CBS</span>
        </h1>
        <p className="text-lg text-gray-600 mb-2">Investment Calculator & Analysis Platform</p>
        <Authenticated>
          <p className="text-xl text-gray-600 mb-6">
            Calculate real estate & gold investment returns for informed decisions
          </p>
          <div className="flex justify-center gap-4 mb-8">
            <button
              onClick={() => setActiveView("calculator")}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                activeView === "calculator"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              New Calculation
            </button>
            <button
              onClick={() => setActiveView("history")}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                activeView === "history"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              Saved Calculations
            </button>
          </div>
        </Authenticated>
        <Unauthenticated>
          <p className="text-xl text-gray-600 mb-6">Sign in to start calculating investment returns</p>
        </Unauthenticated>
      </div>

      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        {activeView === "calculator" ? (
          <Calculator onSaved={() => setActiveView("history")} />
        ) : (
          <CalculationsList onEdit={() => setActiveView("calculator")} />
        )}
      </Authenticated>
    </div>
  );
}
