import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { file, glob } from "astro/loaders";

const postsCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string().trim(),
    excerpt: z.string().trim(),
    publishDate: z.date(),
    tags: z.array(z.string().trim().toLowerCase()),
    image: z.string().optional(),
    draft: z.boolean().optional(),
    quickLinks: z
      .array(
        z.object({
          title: z.string(),
          link: z.url(),
        }),
      )
      .optional(),
  }),
});

const text = z.string().min(1);
const link = z.object({ text, href: text });
const experiment = z.object({ title: text, description: text });

const profiles = defineCollection({
  loader: file("src/data/profile.json"),
  schema: z.object({
    name: text,
    alias: text,
    aliasStory: text,
    description: text,
    greeting: text,
    bio: text,
    anecdote: z.array(link.partial({ href: true })),
    note: z.object({ text, caption: text }),
    socials: z.array(
      z.object({
        name: z.enum(["GitHub", "X", "YouTube", "LinkedIn", "Email"]),
        href: z.url(),
      }),
    ),
    featured: z.array(z.object({ title: text, image: text, copy: text })),
    experiments: z.object({ jam: experiment, pad: experiment }),
    footer: z.array(link),
  }),
});

export const collections = {
  profiles,
  posts: postsCollection,
};
