import { useEffect } from "react";

import Badge from "../components/common/Badge";
import { useAuth } from "../context/useAuth";
import { ABOUT_CONTENT } from "../features/about/aboutContent";
import { AboutSection, NewTabLink } from "../features/about/AboutParts";
import MainLayout from "../layouts/MainLayout";

function About() {
  const { user } = useAuth();
  const { hero, features, stack, credits, project, links, newTabHint } =
    ABOUT_CONTENT;
  const filledLinks = links.items.filter((item) => item.href.trim());

  // The footer link sits at the bottom, so start this page at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <MainLayout username={user?.name}>
      <div className="mx-auto max-w-2xl space-y-6 wrap-break-words">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-fg">{hero.title}</h1>
          <p className="text-lg text-muted">{hero.tagline}</p>
        </header>

        <AboutSection title={features.title}>
          <ul className="list-disc space-y-1 pl-5">
            {features.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </AboutSection>

        <AboutSection title={stack.title}>
          <ul className="flex flex-wrap gap-2">
            {stack.items.map((item) => (
              <li key={item}>
                <Badge className="bg-canvas">{item}</Badge>
              </li>
            ))}
          </ul>
        </AboutSection>

        <AboutSection title={credits.title}>
          <p>{credits.text}</p>
          <NewTabLink {...credits.link} hint={newTabHint} />
        </AboutSection>

        <AboutSection title={project.title}>
          <p>{project.text}</p>
        </AboutSection>

        {filledLinks.length > 0 && (
          <AboutSection title={links.title}>
            <ul className="flex flex-wrap gap-x-6">
              {filledLinks.map((item) => (
                <li key={item.label}>
                  <NewTabLink {...item} hint={newTabHint} />
                </li>
              ))}
            </ul>
          </AboutSection>
        )}
      </div>
    </MainLayout>
  );
}

export default About;
