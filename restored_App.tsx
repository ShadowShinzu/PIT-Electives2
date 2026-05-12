import { useState } from "react";

interface CoffeeShop {
  id: number;
  name: string;
  ambiance: string;
  budget: string;
  wifi: boolean;
  description: string;
}

interface Message {
  sender: "user" | "ai";
  text: string;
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

  /* AUTHENTICATION */
  const [isLoggedIn, setIsLoggedIn] =
    useState(false);

  const [username, setUsername] =
    useState("");

  const [password, setPassword] =
    useState("");

  /* AI STATES */
  const [budget, setBudget] = useState("");
  const [purpose, setPurpose] = useState("");
  const [ambiance, setAmbiance] =
    useState("");

  const [recommendation, setRecommendation] =
    useState<CoffeeShop | null>(null);

  const [favorites, setFavorites] =
    useState<CoffeeShop[]>([]);

  const [showFavorites, setShowFavorites] =
    useState(false);

  const [messages, setMessages] = useState<
    Message[]
  >([
    {
      sender: "ai",
      text: "Hi 👋 I'm BrewScape AI. Tell me your coffee shop preferences and I'll recommend the perfect café for you.",
    },
  ]);

/* LOGIN FUNCTION */
const handleLogin = () => {
  if (!username || !password) {
    alert("Please fill in all fields.");
    return;
  }

  setIsLoggedIn(true);
};

  /* AI RECOMMENDATION */
  const handleRecommend = () => {
    const userMessage = `I want a ${
      ambiance || "nice"
    } coffee shop for ${
      purpose || "hanging out"
    } with a budget of ${
      budget || "any budget"
    }.`;

    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        text: userMessage,
      },
    ]);

    const result = coffeeShops.find(
      (shop) =>
        shop.ambiance.toLowerCase() ===
        ambiance.toLowerCase()
    );

    if (result) {
      setRecommendation(result);

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `I recommend ${result.name} ☕`,
        },
      ]);
    } else {
      setRecommendation(null);

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "Sorry 😔 I couldn't find a coffee shop matching your preferences.",
        },
      ]);
    }
  };

  /* FAVORITES */
  const handleAddFavorite = () => {
    if (!recommendation) return;

    const alreadyFavorite = favorites.some(
      (shop) => shop.id === recommendation.id
    );

    if (alreadyFavorite) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `${recommendation.name} is already in your favorites ❤️`,
        },
      ]);
      return;
    }

    setFavorites((prev) => [
      ...prev,
      recommendation,
    ]);

    setMessages((prev) => [
      ...prev,
      {
        sender: "ai",
        text: `${recommendation.name} has been added to your favorites ❤️`,
      },
    ]);
  };

  /* LOGIN PAGE */
if (!isLoggedIn) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2d1b12] via-[#3e2723] to-[#1c120d] flex justify-center items-center p-5">

      <div className="w-full max-w-md bg-[#fff8f0] rounded-[35px] p-10 shadow-2xl border border-[#8d5524]/40 relative overflow-hidden">

        {/* BACKGROUND ICON */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-[220px] opacity-[0.05] rotate-[-15deg]">
            ☕
          </div>
        </div>

        <div className="relative z-10">

          {/* LOGO */}
          <div className="text-center">
            <div className="text-7xl mb-4 animate-bounce">
              ☕
            </div>

            <h1 className="text-4xl font-extrabold text-[#5d4037]">
              BrewScape AI
            </h1>

            <p className="text-[#8d5524] mt-3">
              Login to continue to your AI coffee assistant
            </p>
          </div>

          {/* FORM */}
          <div className="mt-8 space-y-5">

            {/* USERNAME */}
            <div>
              <label className="block text-[#5d4037] font-semibold mb-2">
                Username
              </label>

              <input
                type="text"
                placeholder="Enter Username"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value)
                }
                className="w-full p-4 rounded-2xl border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80] bg-white"
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block text-[#5d4037] font-semibold mb-2">
                Password
              </label>

              <input
                type="password"
                placeholder="Enter Password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                className="w-full p-4 rounded-2xl border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80] bg-white"
              />
            </div>

            {/* LOGIN BUTTON */}
            <button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-[#6f4e37] to-[#c68642] text-white py-4 rounded-2xl text-xl font-bold hover:scale-[1.02] transition duration-300 shadow-xl"
            >
              Login to BrewScape ☕
            </button>

            {/* DEMO TEXT */}
            <p className="text-center text-sm text-[#8d5524] mt-3">
              Demo Login Only • No database connected
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

  /* MAIN APP */
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2d1b12] via-[#3e2723] to-[#1c120d] flex justify-center items-center p-5">

      {/* MAIN CONTAINER */}
      <div className="w-full max-w-5xl h-[92vh] bg-[#fff8f0] rounded-[35px] overflow-hidden shadow-2xl border border-[#8d5524]/40 flex flex-col">

        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#6f4e37] to-[#8d5524] p-6 flex items-center justify-between shadow-lg">

          <div>
            <h1 className="text-3xl font-extrabold text-white">
              ☕ BrewScape AI
            </h1>

            <p className="text-[#ffe0b2] text-sm mt-1">
              Welcome, {username}
            </p>
          </div>

          <div className="flex items-center gap-3">

            {/* FAVORITES BUTTON */}
            <button
              onClick={() =>
                setShowFavorites(!showFavorites)
              }
              className="bg-white/20 hover:bg-white/30 transition px-5 py-2 rounded-2xl text-white font-semibold"
            >
              ❤️ Favorites
            </button>

            {/* LOGOUT */}
            <button
              onClick={() =>
                setIsLoggedIn(false)
              }
              className="bg-red-500 hover:bg-red-600 transition px-5 py-2 rounded-2xl text-white font-semibold"
            >
              Logout
            </button>

            {/* STATUS */}
            <div className="bg-white/20 px-4 py-2 rounded-2xl text-white text-sm">
              AI Online
            </div>
          </div>
        </div>

        {/* FAVORITES PAGE */}
        {showFavorites ? (
          <div className="flex-1 overflow-y-auto bg-[#f8efe7] p-8">

            <div className="flex justify-between items-center mb-8">
              <h2 className="text-4xl font-extrabold text-[#5d4037]">
                ❤️ My Favorite Coffee Shops
              </h2>

              <button
                onClick={() =>
                  setShowFavorites(false)
                }
                className="bg-[#8d5524] hover:bg-[#6f4e37] transition text-white px-5 py-3 rounded-2xl font-bold"
              >
                ← Back to Chat
              </button>
            </div>

            {favorites.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center shadow-lg border border-[#e0b07a]">
                <div className="text-7xl mb-4">
                  ☕
                </div>

                <h3 className="text-2xl font-bold text-[#5d4037]">
                  No Favorites Yet
                </h3>

                <p className="text-[#6d4c41] mt-3">
                  Add coffee shops to your
                  favorites list.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {favorites.map((favorite) => (
                  <div
                    key={favorite.id}
                    className="bg-white rounded-3xl p-6 shadow-xl border border-[#e0b07a]"
                  >
                    <h3 className="text-3xl font-extrabold text-[#5d4037]">
                      ☕ {favorite.name}
                    </h3>

                    <p className="text-[#6d4c41] mt-4">
                      {favorite.description}
                    </p>

                    <div className="grid grid-cols-2 gap-4 mt-6">

                      <div className="bg-[#fff8f0] p-4 rounded-2xl border border-[#f0c38e]">
                        <p className="text-sm text-[#8d5524] font-semibold">
                          Budget
                        </p>

                        <h4 className="font-bold text-[#5d4037] mt-1">
                          {favorite.budget}
                        </h4>
                      </div>

                      <div className="bg-[#fff8f0] p-4 rounded-2xl border border-[#f0c38e]">
                        <p className="text-sm text-[#8d5524] font-semibold">
                          Ambiance
                        </p>

                        <h4 className="font-bold text-[#5d4037] mt-1">
                          {favorite.ambiance}
                        </h4>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* CHAT AREA */}
            <div className="flex-1 overflow-y-auto px-6 py-6 bg-[#f8efe7]">

              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex mb-4 ${
                    msg.sender === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[75%] px-5 py-4 rounded-3xl shadow-md ${
                      msg.sender === "user"
                        ? "bg-[#8d5524] text-white rounded-br-md"
                        : "bg-white text-[#4e342e] rounded-bl-md"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* RECOMMENDATION */}
              {recommendation && (
                <div className="bg-white rounded-[30px] p-8 shadow-xl border border-[#e0b07a] mt-5">

                  <h2 className="text-4xl font-extrabold text-[#5d4037]">
                    ☕ {recommendation.name}
                  </h2>

                  <p className="text-[#6d4c41] mt-4 text-lg">
                    {recommendation.description}
                  </p>

                  <div className="grid md:grid-cols-3 gap-5 mt-8">

                    <div className="bg-[#fff8f0] rounded-2xl p-5 text-center border border-[#f0c38e]">
                      <p className="text-sm text-[#8d5524] font-semibold">
                        ☕ Ambiance
                      </p>

                      <h3 className="text-xl font-bold text-[#5d4037] mt-2">
                        {recommendation.ambiance}
                      </h3>
                    </div>

                    <div className="bg-[#fff8f0] rounded-2xl p-5 text-center border border-[#f0c38e]">
                      <p className="text-sm text-[#8d5524] font-semibold">
                        💰 Budget
                      </p>

                      <h3 className="text-xl font-bold text-[#5d4037] mt-2">
                        {recommendation.budget}
                      </h3>
                    </div>

                    <div className="bg-[#fff8f0] rounded-2xl p-5 text-center border border-[#f0c38e]">
                      <p className="text-sm text-[#8d5524] font-semibold">
                        📶 WiFi
                      </p>

                      <h3 className="text-xl font-bold text-[#5d4037] mt-2">
                        {recommendation.wifi
                          ? "Available"
                          : "Unavailable"}
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={handleAddFavorite}
                    className="w-full mt-8 bg-gradient-to-r from-[#8d5524] to-[#c68642] hover:scale-[1.02] transition duration-300 text-white py-4 rounded-2xl text-lg font-bold shadow-lg"
                  >
                    Add to Favorites ❤️ ☕
                  </button>
                </div>
              )}
            </div>

            {/* INPUT SECTION */}
            <div className="bg-white border-t border-[#e0b07a] p-6">

              <div className="grid md:grid-cols-3 gap-4">

                <select
                  value={budget}
                  onChange={(e) =>
                    setBudget(e.target.value)
                  }
                  className="p-4 rounded-2xl border-2 border-[#d7a86e]"
                >
                  <option value="">
                    Select Budget
                  </option>

                  <option value="₱100 - ₱200">
                    ₱100 - ₱200
                  </option>

                  <option value="₱200 - ₱300">
                    ₱200 - ₱300
                  </option>
                </select>

                <select
                  value={purpose}
                  onChange={(e) =>
                    setPurpose(e.target.value)
                  }
                  className="p-4 rounded-2xl border-2 border-[#d7a86e]"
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

                <select
                  value={ambiance}
                  onChange={(e) =>
                    setAmbiance(e.target.value)
                  }
                  className="p-4 rounded-2xl border-2 border-[#d7a86e]"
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

              <button
                onClick={handleRecommend}
                className="w-full mt-5 bg-gradient-to-r from-[#6f4e37] to-[#c68642] text-white py-5 rounded-2xl text-xl font-bold shadow-xl"
              >
                Ask BrewScape AI ☕
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;