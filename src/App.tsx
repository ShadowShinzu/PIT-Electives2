import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "./supabaseClient";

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

interface BrewscapeAiResponse {
  answer?: string;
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

  const [authMode, setAuthMode] =
    useState<"login" | "register">("login");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [username, setUsername] =
    useState("");

  const [authMessage, setAuthMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);

  /* AI STATES */
  const [budget, setBudget] = useState("");
  const [purpose, setPurpose] = useState("");
  const [ambiance, setAmbiance] =
    useState("");

  const [recommendation, setRecommendation] =
    useState<CoffeeShop | null>(null);

  const [aiInsight, setAiInsight] =
    useState("");

  const [favorites, setFavorites] =
    useState<CoffeeShop[]>([]);

  const [showFavorites, setShowFavorites] =
    useState(false);

  const [showSidebar, setShowSidebar] =
    useState(false);

  const [messages, setMessages] = useState<
    Message[]
  >([
    {
      sender: "ai",
      text: "Hi 👋 I'm BrewScape AI. Tell me your preferences & budget and I'll recommend the perfect café for you.",
    },
  ]);

  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoggedIn(Boolean(session));
      if (session) {
        loadFavorites(session);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsLoggedIn(Boolean(session));
      if (session) {
        loadFavorites(session);
      } else {
        setFavorites([]);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadFavorites = async (activeSession: any) => {
    if (!isSupabaseConfigured || !activeSession) return;

    const { data, error } = await supabase
      .from("favorites")
      .select("shop_id")
      .eq("user_id", activeSession.user.id);

    if (error) {
      console.warn("Failed to load favorites:", error.message);
      return;
    }

    if (data) {
      const favoriteShops = data
        .map((item: any) => 
          coffeeShops.find((shop) => shop.id === item.shop_id)
        )
        .filter(Boolean);
      setFavorites(favoriteShops);
    }
  };

  const logConversation = async (
    userMessage: string,
    assistantMessage: string
  ) => {
    if (!isSupabaseConfigured || !session) return;

    const { error } = await supabase.from("conversations").insert([
      {
        user_id: session.user.id,
        role: "user",
        message: userMessage,
      },
      {
        user_id: session.user.id,
        role: "assistant",
        message: assistantMessage,
      },
    ]);

    if (error) {
      console.warn("Failed to log conversation:", error.message);
    }
  };

  /* LOGIN FUNCTION */
  const handleLogin = async () => {
    setAuthMessage(null);

    if (!username || !password) {
      setAuthMessage({ text: "Please fill in all fields.", type: "error" });
      return;
    }

    if (!isSupabaseConfigured) {
      setAuthMessage({ text: "Supabase is not configured. Check your .env file.", type: "error" });
      return;
    }

    // Look up the email associated with this username from the profiles table
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("email")
      .eq("username", username.trim())
      .single();

    if (profileError || !profileData?.email) {
      setAuthMessage({ text: "Username not found. Please check your username and try again.", type: "error" });
      console.error("Profile lookup error:", profileError);
      setPassword("");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: profileData.email,
      password,
    });

    if (error) {
      setAuthMessage({ text: error.message, type: "error" });
      setPassword("");
      return;
    }

    if (data.session) {
      setIsLoggedIn(true);
      setSession(data.session);
      await loadFavorites(data.session);
      setAuthMessage(null);
      setUsername("");
      setPassword("");
    }
  };

  const handleRegister = async () => {
    setAuthMessage(null);

    if (!username || !email || !password) {
      setAuthMessage({ text: "Please fill in all fields.", type: "error" });
      return;
    }

    if (!isSupabaseConfigured) {
      setAuthMessage({ text: "Supabase is not configured. Check your .env file.", type: "error" });
      return;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
          display_name: username,
        },
        emailRedirectTo: undefined,
      },
    });

    if (error) {
      setAuthMessage({ text: error.message, type: "error" });
      return;
    }

    setAuthMessage({ text: "Registration successful! Check your email to confirm your account, then log in.", type: "success" });
    // Clear form fields
    setUsername("");
    setEmail("");
    setPassword("");
    setAuthMode("login");
  };

  /* AI RECOMMENDATION */
  const handleRecommend = async () => {
    const userMessage = `I want a ${
      ambiance || "nice"
    } coffee shop for ${
      purpose || "hanging out"
    } with a budget of ${
      budget || "any budget"
    }.`;

    setAiInsight("");
    const nextMessages: Message[] = [
      ...messages,
      {
        sender: "user",
        text: userMessage,
      },
    ];
    setMessages(nextMessages);

    const result = coffeeShops.find(
      (shop) =>
        shop.ambiance.toLowerCase() ===
        ambiance.toLowerCase()
    );

    if (result) {
      setRecommendation(result);

      if (isSupabaseConfigured) {
        const prompt = `You are BrewScape AI. The user asked: "${userMessage}". The recommended coffee shop is ${result.name} with ${result.ambiance} ambiance, ${result.budget} budget, and ${result.wifi ? "WiFi available" : "no WiFi"}. In 1-2 sentences, explain what ${result.name} offers and why it is a good fit for this request.`;

        const { data, error } = await supabase.functions.invoke(
          "brewscape-ai",
          {
            body: {
              type: "chat",
              text: prompt,
              userId: session?.user?.id,
            },
          }
        );

        const chatReply = `I found a great match for you: ${result.name}.`;
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: chatReply,
          },
        ]);

        if (error) {
          console.warn("AI function error:", error);
          const fallbackInsight = `${result.name} is perfect for your needs with its ${result.ambiance.toLowerCase()} vibe and ${result.wifi ? "WiFi" : "cozy atmosphere"}.`;
          setAiInsight(fallbackInsight);
          await logConversation(userMessage, chatReply);
        } else {
          const aiData = data as BrewscapeAiResponse;
          const answer =
            aiData?.answer ||
            `${result.name} offers a welcoming ${result.ambiance.toLowerCase()} space and fits your budget.`;
          setAiInsight(answer);
          await logConversation(userMessage, answer);
        }
      } else {
        const chatReply = `I found a great match for you: ${result.name}.`;
        const fallbackInsight = `${result.name} offers a welcoming ${result.ambiance.toLowerCase()} space and fits your budget.`;
        setAiInsight(fallbackInsight);
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: chatReply,
          },
        ]);
        await logConversation(userMessage, fallbackInsight);
      }
    } else {
      setRecommendation(null);
      const fallbackText =
        "Sorry 😔 I couldn't find a coffee shop matching your preferences.";
      setAiInsight("");
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: fallbackText,
        },
      ]);
    }
  };

  /* FAVORITES */
  const handleAddFavorite = async () => {
    if (!recommendation) return;

    const alreadyFavorite = favorites.some(
      (shop) => shop.id === recommendation.id
    );

    if (alreadyFavorite) {
      // Remove from favorites
      if (isSupabaseConfigured && session) {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", session.user.id)
          .eq("shop_id", recommendation.id);

        if (error) {
          alert(error.message);
          return;
        }

        await loadFavorites(session);
      } else {
        setFavorites((prev) =>
          prev.filter((shop) => shop.id !== recommendation.id)
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `${recommendation.name} has been removed from your favorites 💔`,
        },
      ]);
    } else {
      // Add to favorites
      if (isSupabaseConfigured && session) {
        const { error } = await supabase.from("favorites").insert({
          user_id: session.user.id,
          shop_id: recommendation.id,
        });

        if (error) {
          alert(error.message);
          return;
        }

        await loadFavorites(session);
      } else {
        setFavorites((prev) => [
          ...prev,
          recommendation,
        ]);
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `${recommendation.name} has been added to your favorites ❤️`,
        },
      ]);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setIsLoggedIn(false);
    setSession(null);
    setFavorites([]);
    setRecommendation(null);
    setAiInsight("");
    setMessages([
      {
        sender: "ai",
        text: "Hi 👋 I'm BrewScape AI. Tell me your coffee shop preferences and I'll recommend the perfect café for you.",
      },
    ]);
    setBudget("");
    setPurpose("");
    setAmbiance("");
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
              {authMode === "login"
                ? "Login to continue to your AI coffee assistant"
                : "Register a new BrewScape account"
              }
            </p>
          </div>

          {/* FORM */}
          <div className="mt-8 space-y-5">

            {/* Username — always shown */}
            <div>
              <label className="block text-[#5d4037] font-semibold mb-2">
                Username
              </label>

              <input
                type="text"
                placeholder="Enter Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-4 rounded-2xl border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80] bg-white"
              />
            </div>

            {/* Email — only shown on register */}
            {authMode === "register" && (
              <div>
                <label className="block text-[#5d4037] font-semibold mb-2">
                  Email
                </label>

                <input
                  type="email"
                  placeholder="Enter Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-4 rounded-2xl border-2 border-[#d7a86e] focus:outline-none focus:ring-4 focus:ring-[#ffcc80] bg-white"
                />
              </div>
            )}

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

            {/* AUTH MESSAGE BANNER */}
            {authMessage && (
              <div
                className={`w-full px-4 py-3 rounded-2xl text-sm font-semibold text-center animate-[fadeSlideIn_0.3s_ease-out] ${
                  authMessage.type === "error"
                    ? "bg-red-100 text-red-700 border border-red-300"
                    : "bg-green-100 text-green-700 border border-green-300"
                }`}
              >
                {authMessage.type === "error" ? "⚠️" : "✅"} {authMessage.text}
              </div>
            )}

            <div className="flex flex-col gap-4">
              <button
                onClick={authMode === "login" ? handleLogin : handleRegister}
                className="w-full bg-gradient-to-r from-[#6f4e37] to-[#c68642] text-white py-4 rounded-2xl text-xl font-bold hover:scale-[1.02] transition duration-300 shadow-xl"
              >
                {authMode === "login" ? "Login to BrewScape ☕" : "Register to BrewScape ☕"}
              </button>

              <button
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthMessage(null);
                }}
                className="w-full rounded-2xl border border-[#d7a86e] bg-white py-4 text-lg font-semibold text-[#5d4037] hover:bg-[#f5f5f5] transition duration-300"
              >
                {authMode === "login" ? "New to BrewScape? Register" : "Already have an account? Login"}
              </button>
            </div>

            {/* HINT TEXT */}
            <p className="text-center text-sm text-[#8d5524] mt-3">
              {authMode === "login" ? "Login with your username & password" : "Register to start using BrewScape AI"}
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
      <div className="w-full max-w-6xl h-[92vh] bg-[#fff8f0] rounded-[35px] overflow-hidden shadow-2xl border border-[#8d5524]/40 flex">

        {/* SIDEBAR */}
        {showSidebar && (
          <div className="w-80 bg-[#f5f0e8] border-r border-[#d7a86e] flex flex-col">
            <div className="p-6 border-b border-[#d7a86e]">
              <h2 className="text-2xl font-bold text-[#5d4037]">Menu</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* FAVORITES SECTION */}
              <div>
                <h3 className="text-lg font-semibold text-[#8d5524] mb-3">❤️ Favorites</h3>
                {favorites.length === 0 ? (
                  <p className="text-sm text-[#6d4c41]">No favorites yet</p>
                ) : (
                  <div className="space-y-2">
                    {favorites.map((favorite) => (
                      <div
                        key={favorite.id}
                        className="bg-white p-3 rounded-xl border border-[#e0b07a] shadow-sm"
                      >
                        <p className="font-semibold text-[#5d4037]">{favorite.name}</p>
                        <p className="text-xs text-[#6d4c41] mt-1">{favorite.ambiance}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* LATEST CONVERSATION SECTION */}
              <div>
                <h3 className="text-lg font-semibold text-[#8d5524] mb-3">💬 Latest Conversation</h3>
                {messages.length === 0 ? (
                  <p className="text-sm text-[#6d4c41]">No conversation yet</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {messages.slice(-5).map((msg, index) => (
                      <div
                        key={index}
                        className={`p-3 rounded-xl text-sm ${
                          msg.sender === "user"
                            ? "bg-[#8d5524] text-white ml-8"
                            : "bg-white text-[#4e342e] mr-8 border border-[#e0b07a]"
                        }`}
                      >
                        {msg.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#d7a86e]">
              <button
                onClick={() => setShowSidebar(false)}
                className="w-full bg-[#8d5524] hover:bg-[#6f4e37] text-white py-2 rounded-xl font-semibold transition"
              >
                Close Menu
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT */}
        <div className="flex-1 flex flex-col">
          {/* HEADER */}
          <div className="bg-gradient-to-r from-[#6f4e37] to-[#8d5524] p-6 flex items-center justify-between shadow-lg">

            <div>
              <h1 className="text-3xl font-extrabold text-white">
                ☕ BrewScape AI
              </h1>

              <p className="text-[#ffe0b2] text-sm mt-1">
                Welcome, {session?.user?.user_metadata?.username || session?.user?.email || "friend"}
              </p>
            </div>

            <div className="flex items-center gap-3">

              {/* SIDEBAR TOGGLE */}
              <button
                onClick={() =>
                  setShowSidebar(!showSidebar)
                }
                className="bg-white/20 hover:bg-white/30 transition px-5 py-2 rounded-2xl text-white font-semibold"
              >
                ☰ Menu
              </button>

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
                onClick={handleLogout}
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

                  {aiInsight && (
                    <div className="bg-[#fdf2e9] rounded-3xl p-6 border border-[#f0c38e] mt-6">
                      <p className="text-[#5d4037] font-semibold text-sm uppercase tracking-[0.2em] mb-2">
                        BrewScape AI Insight
                      </p>
                      <p className="text-[#6d4c41] text-base">
                        {aiInsight}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={handleAddFavorite}
                    className={`w-full mt-8 hover:scale-[1.02] transition duration-300 text-white py-4 rounded-2xl text-lg font-bold shadow-lg ${
                      favorites.some((shop) => shop.id === recommendation.id)
                        ? "bg-gradient-to-r from-red-600 to-red-500"
                        : "bg-gradient-to-r from-[#8d5524] to-[#c68642]"
                    }`}
                  >
                    {favorites.some((shop) => shop.id === recommendation.id)
                      ? "Remove from Favorites 💔 ☕"
                      : "Add to Favorites ❤️ ☕"}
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
    </div>
  );
}

export default App;