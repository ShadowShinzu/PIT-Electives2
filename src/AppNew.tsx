import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";
const supabase = createClient(supabaseUrl, supabaseKey);
const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

interface CoffeeShop {
  id: number;
  name: string;
  ambiance: string;
  budget: string;
  wifi: boolean;
  description: string;
}

interface Favorite {
  id: number;
  user_id: string;
  shop_id: number;
  name: string;
  ambiance: string;
  budget: string;
  wifi: boolean;
  description: string;
  note: string;
}

const defaultCoffeeShops: CoffeeShop[] = [
  {
    id: 1,
    name: "Brew Haven",
    ambiance: "Quiet",
    budget: "₱150 - ₱250",
    wifi: true,
    description: "Perfect for studying with relaxing ambiance and fast WiFi.",
  },
  {
    id: 2,
    name: "Midnight Cafe",
    ambiance: "Cozy",
    budget: "₱200 - ₱300",
    wifi: true,
    description: "Great for night study sessions and casual meetings.",
  },
  {
    id: 3,
    name: "Daily Grind",
    ambiance: "Modern",
    budget: "₱100 - ₱200",
    wifi: false,
    description: "Affordable coffee shop with minimalist design.",
  },
];

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authMode, setAuthMode] = useState<"signIn" | "signUp">("signIn");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [budget, setBudget] = useState("");
  const [purpose, setPurpose] = useState("");
  const [ambiance, setAmbiance] = useState("");
  const [recommendation, setRecommendation] = useState<CoffeeShop | null>(null);
  const [aiReason, setAiReason] = useState("");
  const [coffeeShops, setCoffeeShops] = useState<CoffeeShop[]>(defaultCoffeeShops);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStatusMessage(
        "Supabase is not configured. Authentication and database features are disabled until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set."
      );
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session) => {
        setSession(session);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || !isSupabaseConfigured) {
      return;
    }
    loadFavorites();
    loadCoffeeShops();
  }, [session]);

  const loadCoffeeShops = async () => {
    if (!isSupabaseConfigured) {
      return;
    }

    const { data, error } = await supabase
      .from("coffee_shops")
      .select("*");

    if (error) {
      setErrorMessage(
        "Could not load coffee shops from the database. Using local fallback."
      );
      return;
    }

    if (data?.length) {
      setCoffeeShops(data);
    }
  };

  const loadFavorites = async () => {
    if (!isSupabaseConfigured || !session) {
      return;
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("*")
      .eq("user_id", session.user.id);

    if (error) {
      setErrorMessage("Could not load favorites from the database.");
      return;
    }

    setFavorites(data ?? []);
  };

  const handleAuth = async () => {
    if (authMode === "signUp" && !username) {
      setErrorMessage("Username is required for sign-up.");
      setStatusMessage("");
      return;
    }

    if (!email || !password) {
      setErrorMessage("Email and password are required.");
      setStatusMessage("");
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMessage(
        "Supabase is not configured. Cannot complete authentication."
      );
      return;
    }

    setLoading(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const result =
        authMode === "signUp"
          ? await supabase.auth.signUp({ email, password })
          : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setErrorMessage(result.error.message);
      } else {
        if (authMode === "signUp" && result.data.user) {
          // Create profile with username
          const { error: profileError } = await supabase
            .from("profiles")
            .insert({
              id: result.data.user.id,
              username: username,
              email: email,
            });

          if (profileError) {
            setErrorMessage("Account created but failed to save profile: " + profileError.message);
          } else {
            setStatusMessage("Check your email to confirm your account.");
          }
        } else {
          setStatusMessage("Signed in successfully.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!isSupabaseConfigured) {
      return;
    }

    await supabase.auth.signOut();
    setSession(null);
    setStatusMessage("Signed out.");
  };

  const handleRecommend = () => {
    setErrorMessage("");
    setStatusMessage("");

    if (!budget || !purpose || !ambiance) {
      setErrorMessage("Please choose budget, purpose, and ambiance.");
      return;
    }

    const budgetLabel = budget === "100" ? "₱100 - ₱200" : "₱200 - ₱300";
    const scoredShops = coffeeShops
      .map((shop) => ({
        shop,
        score:
          (shop.ambiance.toLowerCase() === ambiance.toLowerCase() ? 40 : 0) +
          (shop.budget === budgetLabel ? 30 : 0) +
          (purpose === "Study" && shop.wifi ? 15 : 0) +
          (purpose === "Work" && shop.wifi ? 15 : 0) +
          (purpose === "Relax" && !shop.wifi ? 10 : 5),
      }))
      .sort((a, b) => b.score - a.score);

    const best = scoredShops[0];

    if (!best || best.score < 30) {
      setRecommendation(null);
      setAiReason(
        "No strong match found. Try adjusting your budget or ambiance for a better recommendation."
      );
      return;
    }

    setRecommendation(best.shop);
    setAiReason(
      `BrewScape AI recommends ${best.shop.name} because it fits your ${ambiance.toLowerCase()} vibe and ${budgetLabel} budget while delivering the right environment for ${purpose.toLowerCase()}.`
    );
  };

  const handleAddFavorite = async () => {
    if (!recommendation) {
      setErrorMessage("Generate a recommendation before saving a favorite.");
      return;
    }

    if (!session || !isSupabaseConfigured) {
      setErrorMessage("Sign in and configure Supabase to save favorites.");
      return;
    }

    setLoading(true);
    const favorite = {
      user_id: session.user.id,
      shop_id: recommendation.id,
      name: recommendation.name,
      ambiance: recommendation.ambiance,
      budget: recommendation.budget,
      wifi: recommendation.wifi,
      description: recommendation.description,
      note: `Saved on ${new Date().toLocaleDateString()}`,
    };

    const { error } = await supabase.from("favorites").insert(favorite);

    if (error) {
      setErrorMessage("Unable to save favorite: " + error.message);
    } else {
      setStatusMessage(`${recommendation.name} saved to favorites.`);
      await loadFavorites();
    }

    setLoading(false);
  };

  const handleRemoveFavorite = async (favorite: Favorite) => {
    if (!session || !isSupabaseConfigured) {
      setErrorMessage("Sign in and configure Supabase to delete favorites.");
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("id", favorite.id);

    if (error) {
      setErrorMessage("Unable to remove favorite: " + error.message);
    } else {
      setStatusMessage(`${favorite.name} removed from favorites.`);
      await loadFavorites();
    }

    setLoading(false);
  };

  const activeNavClasses =
    "block rounded-2xl px-4 py-2 transition hover:bg-white/10";

  return (
    <div className="min-h-screen min-w-full bg-[#e6ccb2] text-[#3e2723]">
      <nav className="bg-[#6f4e37] text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <h1 className="text-3xl font-extrabold tracking-wide sm:text-4xl">
            ☕ BrewScape AI
          </h1>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setShowMobileMenu((value) => !value)}
              className="rounded-2xl border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
            >
              Menu
            </button>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <button className={activeNavClasses}>Home</button>
            <button className={activeNavClasses}>Favorites</button>
            <button className={activeNavClasses}>Profile</button>
          </div>

          <div className="flex items-center gap-3">
            {session?.user?.email ? (
              <>
                <span className="text-sm font-medium">
                  Signed in as {session.user.email}
                </span>
                <button
                  onClick={handleSignOut}
                  className="rounded-2xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold transition hover:bg-white/20"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <span className="rounded-2xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold">
                Guest mode
              </span>
            )}
          </div>
        </div>

        {showMobileMenu && (
          <div className="border-t border-white/20 bg-[#5f3b2e]/90 px-6 py-4 md:hidden">
            <button className={activeNavClasses}>Home</button>
            <button className={activeNavClasses}>Favorites</button>
            <button className={activeNavClasses}>Profile</button>
          </div>
        )}
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <section className="rounded-[32px] bg-[#fff8f0] p-8 shadow-2xl border border-[#d7a86e]">
            <h2 className="text-5xl font-extrabold text-[#5d4037]">
              Intelligent Coffee Recommendation
            </h2>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[#6d4c41]">
              This responsive system combines user preferences with adaptive scoring,
              authentication, and database-backed favorites so you can save and manage your best coffee picks.
            </p>

            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-lg font-semibold text-[#5d4037]">
                  Budget
                </label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-4 text-base shadow-sm outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                >
                  <option value="">Select Budget</option>
                  <option value="100">₱100 - ₱200</option>
                  <option value="200">₱200 - ₱300</option>
                </select>
              </div>

              <div>
                <label className="block text-lg font-semibold text-[#5d4037]">
                  Purpose
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-4 text-base shadow-sm outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                >
                  <option value="">Select Purpose</option>
                  <option value="Study">Study</option>
                  <option value="Work">Work</option>
                  <option value="Relax">Relax</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-lg font-semibold text-[#5d4037]">
                  Ambiance
                </label>
                <select
                  value={ambiance}
                  onChange={(e) => setAmbiance(e.target.value)}
                  className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-4 text-base shadow-sm outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                >
                  <option value="">Select Ambiance</option>
                  <option value="Quiet">Quiet</option>
                  <option value="Cozy">Cozy</option>
                  <option value="Modern">Modern</option>
                </select>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <button
                onClick={handleRecommend}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-[#8d5524] to-[#c68642] px-8 py-4 text-xl font-bold text-white shadow-lg transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Thinking..." : "Generate Recommendation ☕"}
              </button>

              <button
                onClick={handleAddFavorite}
                disabled={!recommendation || !session || loading}
                className="inline-flex items-center justify-center rounded-2xl border border-[#8d5524] bg-white px-8 py-4 text-xl font-bold text-[#5d4037] shadow-lg transition hover:bg-[#fff5ec] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Save Favorite
              </button>
            </div>

            {errorMessage && (
              <div className="mt-6 rounded-3xl border border-red-300 bg-red-50 px-5 py-4 text-red-700">
                {errorMessage}
              </div>
            )}
            {statusMessage && (
              <div className="mt-6 rounded-3xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-emerald-700">
                {statusMessage}
              </div>
            )}

            {recommendation && (
              <div className="mt-10 rounded-[30px] border border-[#d7a86e] bg-[#f5d7b2] p-8 shadow-lg">
                <h3 className="text-4xl font-bold text-[#5d4037]">Recommended Spot</h3>
                <p className="mt-3 text-lg leading-8 text-[#6d4c41]">
                  {recommendation.description}
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
                    <p className="text-xl font-bold text-[#8d5524]">Ambiance</p>
                    <p className="mt-3 text-lg text-[#5d4037]">{recommendation.ambiance}</p>
                  </div>

                  <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
                    <p className="text-xl font-bold text-[#8d5524]">Budget</p>
                    <p className="mt-3 text-lg text-[#5d4037]">{recommendation.budget}</p>
                  </div>

                  <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
                    <p className="text-xl font-bold text-[#8d5524]">WiFi</p>
                    <p className="mt-3 text-lg text-[#5d4037]">
                      {recommendation.wifi ? "Available" : "Unavailable"}
                    </p>
                  </div>
                </div>

                <div className="mt-8 rounded-3xl bg-white p-6">
                  <h4 className="text-2xl font-semibold text-[#5d4037]">Why this recommendation?</h4>
                  <p className="mt-3 text-base leading-7 text-[#6d4c41]">{aiReason}</p>
                </div>
              </div>
            )}
          </section>

          <aside className="space-y-8">
            <section className="rounded-[32px] bg-[#fff8f0] p-8 shadow-2xl border border-[#d7a86e]">
              <h3 className="text-3xl font-bold text-[#5d4037]">{session ? "Your Account" : "Sign In / Sign Up"}</h3>

              {session ? (
                <div className="mt-6 space-y-4">
                  <p className="text-base text-[#6d4c41]">
                    Welcome back, <span className="font-semibold">{session.user.email}</span>.
                  </p>
                  <p className="rounded-3xl bg-white p-4 text-sm text-[#5d4037] shadow-sm">
                    Use the recommendation panel to build a list of favorites and manage them below.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-6">
                  <div className="grid gap-4">
                    {authMode === "signUp" && (
                      <label className="block text-sm font-semibold text-[#5d4037]">
                        Username
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-3 outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                          placeholder="yourusername"
                        />
                      </label>
                    )}

                    <label className="block text-sm font-semibold text-[#5d4037]">
                      Email
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-3 outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                        placeholder="you@example.com"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-[#5d4037]">
                      Password
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-3 w-full rounded-2xl border border-[#d7a86e] bg-white px-4 py-3 outline-none focus:border-[#ffcc80] focus:ring-4 focus:ring-[#ffcc80]/50"
                        placeholder="••••••••"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setAuthMode("signIn")}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                        authMode === "signIn"
                          ? "bg-[#8d5524] text-white"
                          : "bg-white text-[#5d4037] shadow-sm"
                      }`}
                    >
                      Sign In
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthMode("signUp")}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                        authMode === "signUp"
                          ? "bg-[#8d5524] text-white"
                          : "bg-white text-[#5d4037] shadow-sm"
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  <button
                    onClick={handleAuth}
                    disabled={loading}
                    className="w-full rounded-2xl bg-gradient-to-r from-[#8d5524] to-[#c68642] px-5 py-4 text-base font-bold text-white transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading
                      ? "Processing..."
                      : authMode === "signUp"
                      ? "Create Account"
                      : "Sign In"}
                  </button>
                </div>
              )}
            </section>

            <section className="rounded-[32px] bg-[#fff8f0] p-8 shadow-2xl border border-[#d7a86e]">
              <h3 className="text-3xl font-bold text-[#5d4037]">Favorites</h3>
              <p className="mt-3 text-base leading-7 text-[#6d4c41]">
                Save recommended spots to your account and manage them here.
              </p>

              {favorites.length === 0 ? (
                <div className="mt-6 rounded-3xl bg-white p-6 text-sm text-[#6d4c41] shadow-sm">
                  {session
                    ? "No favorites yet. Save a recommendation to see it here."
                    : "Sign in to manage favorites in the database."}
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {favorites.map((favorite) => (
                    <article
                      key={favorite.id}
                      className="rounded-3xl border border-[#d7a86e] bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-xl font-semibold text-[#5d4037]">{favorite.name}</h4>
                          <p className="mt-2 text-sm text-[#6d4c41]">{favorite.description}</p>
                        </div>
                        <button
                          onClick={() => handleRemoveFavorite(favorite)}
                          className="rounded-2xl bg-[#f8d7da] px-4 py-2 text-sm font-semibold text-[#842029] transition hover:bg-[#f5c2c7]"
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>

        <section className="mt-10 rounded-[32px] bg-[#fff8f0] p-8 shadow-2xl border border-[#d7a86e]">
          <h3 className="text-3xl font-bold text-[#5d4037]">System Status</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 text-[#5d4037] shadow-sm">
              <p className="font-semibold">Authentication</p>
              <p className="mt-2 text-sm">
                {session
                  ? "User signed in."
                  : isSupabaseConfigured
                  ? "Guest mode active."
                  : "Supabase not configured."}
              </p>
            </div>
            <div className="rounded-3xl bg-white p-6 text-[#5d4037] shadow-sm">
              <p className="font-semibold">Database</p>
              <p className="mt-2 text-sm">
                {isSupabaseConfigured
                  ? "Database features are available."
                  : "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
