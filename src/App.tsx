import { useState } from "react";

interface CoffeeShop {
  id: number;
  name: string;
  ambiance: string;
  budget: string;
  wifi: boolean;
  description: string;
}

function App() {
  const coffeeShops: CoffeeShop[] = [
    {
      id: 1,
      name: "Brew Haven",
      ambiance: "Quiet",
      budget: "₱150 - ₱250",
      wifi: true,
      description:
        "Perfect for studying with relaxing ambiance and fast WiFi.",
    },
    {
      id: 2,
      name: "Midnight Cafe",
      ambiance: "Cozy",
      budget: "₱200 - ₱300",
      wifi: true,
      description:
        "Great for night study sessions and casual meetings.",
    },
    {
      id: 3,
      name: "Daily Grind",
      ambiance: "Modern",
      budget: "₱100 - ₱200",
      wifi: false,
      description:
        "Affordable coffee shop with minimalist design.",
    },
  ];

  const [budget, setBudget] = useState("");
  const [purpose, setPurpose] = useState("");
  const [ambiance, setAmbiance] = useState("");

  const [recommendation, setRecommendation] =
    useState<CoffeeShop | null>(null);
  const [favorites, setFavorites] = useState<CoffeeShop[]>([]);
  const [message, setMessage] = useState("");

  const handleRecommend = () => {
    setMessage("");
    const result = coffeeShops.find(
      (shop) =>
        shop.ambiance.toLowerCase() ===
        ambiance.toLowerCase()
    );

    if (result) {
      setRecommendation(result);
    } else {
      setRecommendation(null);
      setMessage("No coffee shop matched your preferences.");
    }
  };

  const handleAddFavorite = () => {
    if (!recommendation) {
      setMessage("Generate a recommendation before adding to favorites.");
      return;
    }

    const alreadyFavorite = favorites.some(
      (shop) => shop.id === recommendation.id
    );

    if (alreadyFavorite) {
      setMessage(`${recommendation.name} is already in your favorites.`);
      return;
    }

    setFavorites((current) => [...current, recommendation]);
    setMessage(`${recommendation.name} added to favorites.`);
  };

  const handleScrollToFavorites = () => {
    document
      .getElementById("favorites-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isFavorite = Boolean(
    recommendation && favorites.some((shop) => shop.id === recommendation.id)
  );

  return (
    <div className="min-h-screen min-w-full bg-[#e6ccb2] text-[#3e2723]">
      {/* NAVBAR */}
      <nav className="bg-[#6f4e37] text-white shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center px-8 py-5">
          <h1 className="text-4xl font-extrabold tracking-wide">
            ☕ BrewScape AI
          </h1>

          <div className="hidden md:flex space-x-8 text-lg font-medium">
            <button className="hover:text-[#ffd180] transition" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              Home
            </button>

            <button
              className="hover:text-[#ffd180] transition"
              onClick={handleScrollToFavorites}
            >
              Favorites
            </button>

            <button className="hover:text-[#ffd180] transition">
              Profile
            </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="text-center py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-6xl font-extrabold text-[#5d4037] mb-6 leading-tight">
            Discover Your
            <span className="text-[#bf6d2e]">
              {" "}
              Perfect Coffee Spot
            </span>
          </h2>

          <p className="text-xl text-[#6d4c41] leading-relaxed">
            Find cafés that match your
            ambiance, budget, and purpose
            using BrewScape AI.
          </p>
        </div>
      </section>

      {/* FORM */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="bg-[#fff8f0] rounded-[30px] shadow-2xl border border-[#d7a86e] p-10">
          <h3 className="text-4xl font-bold text-center text-[#6f4e37] mb-10">
            AI Coffee Recommendation
          </h3>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Budget */}
            <div>
              <label className="block mb-3 font-semibold text-lg text-[#5d4037]">
                Budget
              </label>

              <select
                value={budget}
                onChange={(e) =>
                  setBudget(e.target.value)
                }
                className="w-full p-4 rounded-2xl bg-white border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80]"
              >
                <option value="">
                  Select Budget
                </option>

                <option value="100">
                  ₱100 - ₱200
                </option>

                <option value="200">
                  ₱200 - ₱300
                </option>
              </select>
            </div>

            {/* Purpose */}
            <div>
              <label className="block mb-3 font-semibold text-lg text-[#5d4037]">
                Purpose
              </label>

              <select
                value={purpose}
                onChange={(e) =>
                  setPurpose(e.target.value)
                }
                className="w-full p-4 rounded-2xl bg-white border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80]"
              >
                <option value="">
                  Select Purpose
                </option>

                <option value="Study">
                  Study
                </option>

                <option value="Work">
                  Work
                </option>

                <option value="Relax">
                  Relax
                </option>
              </select>
            </div>

            {/* Ambiance */}
            <div>
              <label className="block mb-3 font-semibold text-lg text-[#5d4037]">
                Ambiance
              </label>

              <select
                value={ambiance}
                onChange={(e) =>
                  setAmbiance(e.target.value)
                }
                className="w-full p-4 rounded-2xl bg-white border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80]"
              >
                <option value="">
                  Select Ambiance
                </option>

                <option value="Quiet">
                  Quiet
                </option>

                <option value="Cozy">
                  Cozy
                </option>

                <option value="Modern">
                  Modern
                </option>
              </select>
            </div>
          </div>

          {/* BUTTON */}
          <div className="text-center">
            <button
              onClick={handleRecommend}
              className="mt-10 bg-gradient-to-r from-[#8d5524] to-[#c68642] hover:scale-105 hover:shadow-xl transition duration-300 text-white px-12 py-4 rounded-2xl text-xl font-bold"
            >
              Generate Recommendation ☕
            </button>
          </div>
        </div>
      </section>

      {/* RESULT */}
      {recommendation && (
        <section className="max-w-5xl mx-auto px-4 pb-20">
          <div className="bg-[#fff8f0] rounded-[30px] shadow-2xl border border-[#d7a86e] p-10">
            <h3 className="text-5xl font-extrabold text-center text-[#6f4e37] mb-10">
              Recommended Coffee Shop
            </h3>

            {/* SHOP CARD */}
            <div className="bg-[#f5d7b2] rounded-3xl p-8 shadow-lg border border-[#e0b07a]">
              <h4 className="text-5xl font-bold text-[#5d4037] mb-5">
                {recommendation.name}
              </h4>

              <p className="text-lg leading-relaxed text-[#6d4c41] mb-8">
                {recommendation.description}
              </p>

              <div className="grid md:grid-cols-3 gap-5">
                <div className="bg-white rounded-2xl p-6 text-center shadow-md">
                  <p className="text-xl font-bold text-[#8d5524]">
                    ☕ Ambiance
                  </p>

                  <p className="mt-3 text-lg text-[#5d4037]">
                    {
                      recommendation.ambiance
                    }
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-6 text-center shadow-md">
                  <p className="text-xl font-bold text-[#8d5524]">
                    💰 Budget
                  </p>

                  <p className="mt-3 text-lg text-[#5d4037]">
                    {recommendation.budget}
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-6 text-center shadow-md">
                  <p className="text-xl font-bold text-[#8d5524]">
                    📶 WiFi
                  </p>

                  <p className="mt-3 text-lg text-[#5d4037]">
                    {recommendation.wifi
                      ? "Available"
                      : "Unavailable"}
                  </p>
                </div>
              </div>

              <button
                onClick={handleAddFavorite}
                disabled={!recommendation || isFavorite}
                className="w-full mt-10 rounded-2xl bg-gradient-to-r from-[#8d5524] to-[#c68642] hover:scale-[1.02] transition duration-300 text-white py-4 text-xl font-bold shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isFavorite ? "Already in Favorites ❤️" : "Add to Favorites ❤️"}
              </button>
              {message && (
                <p className="mt-4 text-center text-sm text-[#5d4037]">
                  {message}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {favorites.length > 0 && (
        <section
          id="favorites-section"
          className="max-w-5xl mx-auto px-4 pb-10"
        >
          <div className="bg-[#fff8f0] rounded-[30px] shadow-2xl border border-[#d7a86e] p-10">
            <h3 className="text-4xl font-bold text-center text-[#6f4e37] mb-8">
              Your Favorites
            </h3>
            <div className="grid gap-5 md:grid-cols-3">
              {favorites.map((favorite) => (
                <div
                  key={favorite.id}
                  className="rounded-3xl bg-white p-6 shadow-md border border-[#e0b07a]"
                >
                  <h4 className="text-2xl font-bold text-[#5d4037] mb-3">
                    {favorite.name}
                  </h4>
                  <p className="text-sm text-[#6d4c41] mb-4">
                    {favorite.description}
                  </p>
                  <p className="text-sm font-semibold text-[#8d5524]">
                    Ambiance: {favorite.ambiance}
                  </p>
                  <p className="text-sm font-semibold text-[#8d5524]">
                    Budget: {favorite.budget}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="bg-[#6f4e37] text-white py-10 text-center">
        <h2 className="text-3xl font-bold mb-3">
          BrewScape AI
        </h2>

        <p className="text-[#ffe0b2] text-lg">
          Intelligent Coffee Shop
          Recommendation System
        </p>

        <p className="mt-4 text-sm text-[#f5d7b2]">
          © 2026 All Rights Reserved
        </p>
      </footer>
    </div>
  );
}

export default App;