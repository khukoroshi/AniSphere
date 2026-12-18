import { useEffect } from "react";
import { useParams } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import Avatar from "../components/common/Avatar";
import { useAuth } from "../context/useAuth";
import useProfile from "../features/profile/useProfile";
import ProfileLayout from "../features/profile/ProfileLayout";
import ProfileBanner from "../features/profile/ProfileBanner";
import ProfileIdentity from "../features/profile/ProfileIdentity";
import ProfileDetails from "../features/profile/ProfileDetails";
import ProfileStats from "../features/profile/ProfileStats";
import ProfileActions from "../features/profile/ProfileActions";
import {
  ProfileSkeleton,
  ProfileError,
  ProfilePrivatePanel,
} from "../features/profile/ProfileStatus";
import useProfileFavorites from "../features/profile/useProfileFavorites";
import ProfileFavorites from "../features/profile/ProfileFavorites";
import useProfileCharacterFavorites from "../features/profile/useProfileCharacterFavorites";
import useProfileAnimeList from "../features/profile/useProfileAnimeList";

function Profile() {
  const { username } = useParams();
  const { user } = useAuth();
  const {
    data: profile,
    loading,
    error,
    refetch,
    patchProfile,
  } = useProfile(username);

  // Private profiles of other people: no section, no request.
  const canShowFavorites =
    Boolean(profile) && (profile.isSelf || !profile.isPrivate);
  const favorites = useProfileFavorites(username, canShowFavorites);
  const characterFavorites = useProfileCharacterFavorites(
    username,
    canShowFavorites,
  );
  const lastUpdates = useProfileAnimeList(username, canShowFavorites, {
    limit: 5,
  });

  // Browser tab title, restored when the page closes.
  useEffect(() => {
    if (!profile) return;

    const previousTitle = document.title;
    document.title = `${profile.displayName} (@${profile.username}) - AniSphere`;

    return () => {
      document.title = previousTitle;
    };
  }, [profile]);

  let content;

  if (loading) {
    content = <ProfileSkeleton />;
  } else if (error) {
    content = <ProfileError error={error} onRetry={refetch} />;
  } else {
    content = (
      <ProfileLayout
        accent={profile.accent}
        banner={<ProfileBanner src={profile.bannerUrl} />}
        avatar={
          <Avatar
            src={profile.avatarUrl}
            name={profile.displayName}
            size="xl"
            decorative
            className="lg:size-56 lg:text-7xl"
          />
        }
        identity={<ProfileIdentity profile={profile} />}
        actions={
          <ProfileActions profile={profile} onProfileChange={patchProfile} />
        }
        details={<ProfileDetails profile={profile} />}
      >
        {profile.stats ? (
          <div className="space-y-8">
            <ProfileStats
              stats={profile.stats}
              isSelf={profile.isSelf}
              username={profile.username}
              lastUpdates={lastUpdates}
            />
            {canShowFavorites && (
              <ProfileFavorites
                favorites={favorites}
                characterFavorites={characterFavorites}
                isSelf={profile.isSelf}
              />
            )}
          </div>
        ) : (
          <ProfilePrivatePanel />
        )}
      </ProfileLayout>
    );
  }

  return <MainLayout username={user?.name}>{content}</MainLayout>;
}

export default Profile;
