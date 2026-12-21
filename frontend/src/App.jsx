import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import MyList from "./pages/MyList";
import AnimeDetail from "./pages/AnimeDetail";
import AnimeCharactersPage from "./pages/AnimeCharactersPage";
import Profile from "./pages/Profile";
import ProfileAnimeList from "./pages/ProfileAnimeList";
import ProfileEdit from "./pages/ProfileEdit";
import Community from "./pages/Community";
import Users from "./pages/Users";
import About from "./pages/About";

import LoginForm from "./components/features/auth/LoginForm";
import RegisterForm from "./components/features/auth/RegisterForm";

import ProtectedRoute from "./components/common/ProtectedRoute";
import GuestRoute from "./components/common/GuestRoute";

// Dev-only: removed from the production build (import.meta.env.DEV is false there).
const DesignPreview = import.meta.env.DEV
  ? lazy(() => import("./pages/DesignPreview"))
  : null;

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />

        <Route path="/anime/:id" element={<AnimeDetail />} />
        <Route path="/anime/:id/characters" element={<AnimeCharactersPage />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="/u/:username/list" element={<ProfileAnimeList />} />
        <Route path="/community" element={<Community />} />
        <Route path="/users" element={<Users />} />
        <Route path="/about" element={<About />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/myList" element={<MyList />} />
          <Route path="/profile/edit" element={<ProfileEdit />} />
        </Route>

        {DesignPreview && (
          <Route
            path="/design"
            element={
              <Suspense fallback={null}>
                <DesignPreview />
              </Suspense>
            }
          />
        )}

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
