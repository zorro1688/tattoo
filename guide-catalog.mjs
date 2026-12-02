export const siteUrl = "https://www.inkfirsttattoo.art";

export const guideSlugs = [
  "first-tattoo-ideas",
  "small-first-tattoo-ideas",
  "first-tattoo-placement",
  "first-tattoo-size"
];

const guides = [
  {
    slug: "first-tattoo-ideas",
    title: "First Tattoo Ideas: How to Choose a Meaningful Design | InkFirst",
    headline: "First Tattoo Ideas: 6 Meaningful Designs and How to Choose",
    description: "Explore six meaningful first tattoo ideas, compare simple and expressive designs, and learn how to choose a personal concept to discuss with your tattoo artist.",
    primaryKeyword: "first tattoo ideas",
    prompts: [
      "a continuous mountain ridgeline rising toward one small eight-point north star, representing independence and finding direction",
      "one complete ginkgo leaf with a gently split fan shape and one short curved stem, representing growth through change",
      "one complete swallow in side flight with both wings and its forked tail fully visible, representing freedom and returning home",
      "a compact vintage camera outline with one simple line extending from it into a short winding path, representing photography, memory, and travel",
      "a small open doorway with one rising sun line visible beyond it, representing a new beginning without using words",
      "two incomplete intersecting circles with one small solid dot centered in their overlap, representing connection and balance"
    ]
  },
  {
    slug: "small-first-tattoo-ideas",
    title: "Small First Tattoo Ideas: Simple, Meaningful Designs | InkFirst",
    headline: "Small First Tattoo Ideas: 6 Simple Designs to Make Your Own",
    description: "Compare six small first tattoo ideas, see which details to simplify, and personalize a design before creating a reference for your tattoo artist.",
    primaryKeyword: "small first tattoo ideas",
    prompts: [
      "one single oval leaf on a short curved stem with one central vein, simple black outline, white background",
      "one five-point star with a clean open center, black outline only, white background",
      "one simple ocean wave drawn with a clean continuous black line, no scenery, white background",
      "one simple mountain outline with two peaks, no shading or surrounding scenery, black line on white background",
      "one small open heart outline with a deliberate gap at its lower point, black outline on white background",
      "two simple offset overlapping circles with open white interiors, black outlines only, no dots or lettering, white background"
]

  },
  {
    slug: "first-tattoo-placement",
    title: "First Tattoo Placement: How to Choose a Spot | InkFirst",
    headline: "First Tattoo Placement: How to Choose a Spot",
    description: "Use visibility, body flow, clothing, and design orientation to narrow down first tattoo placement options.",
    primaryKeyword: "first tattoo placement",
    prompts: [
      "Fine Line first tattoo placement reference for inner arm body flow, delicate vertical composition, creative reference material",
      "Minimalist first tattoo placement reference for a low-visibility location, calm clear composition, creative reference material",
      "Geometric first tattoo placement reference following shoulder body flow, balanced orientation, creative reference material"
    ]
  },
  {
    slug: "first-tattoo-size",
    title: "First Tattoo Size Guide: Compare Scale and Detail | InkFirst",
    headline: "First Tattoo Size: Compare Scale, Detail and Placement",
    description: "Compare first tattoo size in cm and inches, see one design at different scales, and explore how detail and placement affect your reference.",
    primaryKeyword: "first tattoo size",
    prompts: [
      "one single leaf with a clear outer silhouette and one central vein, compact simple composition, black outline on white background",
      "one open botanical sprig with three separated leaves, generous space between lines, black linework on white background",
      "one balanced geometric composition with two offset open circles and a single broad arc, generous negative space, black outline on white background"
]

  }
];

export const guidesBySlug = Object.fromEntries(
  guides.map((guide) => [
    guide.slug,
    {
      ...guide,
      url: `${siteUrl}/guides/${guide.slug}`,
      htmlFile: `guides/${guide.slug}.html`
    }
  ])
);

export function buildGuideMetadata(guide) {
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: guide.url },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: guide.url,
      siteName: "InkFirst"
    }
  };
}

export function buildGuideArticleJsonLd(guide) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.headline,
    description: guide.description,
    mainEntityOfPage: guide.url,
    publisher: {
      "@type": "Organization",
      name: "InkFirst",
      url: siteUrl
    }
  };
}
