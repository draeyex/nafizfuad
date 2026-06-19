import React from "react";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import ProjectsSection from "@/components/ProjectsSection";
import AwardsSection from "@/components/AwardsSection";
import VideosSection from "@/components/VideosSection";
import ContactSection from "@/components/ContactSection";
import ServicesSection from "@/components/ServicesSection";
import RichTextSection from "@/components/sections/RichTextSection";
import ImageSection from "@/components/sections/ImageSection";
import GallerySection from "@/components/sections/GallerySection";
import SpacerSection from "@/components/sections/SpacerSection";
import CtaSection from "@/components/sections/CtaSection";

export type SectionTypeDef = {
  type: string;
  label: string;
  description: string;
  /** React component that renders this section. Receives `data` prop. */
  component: React.ComponentType<{ data: any }>;
  /** Default JSON data for new sections of this type */
  defaultData: Record<string, any>;
  /** Schema for the admin form. Each entry describes one field. */
  fields: FieldSpec[];
  /** Wrap in an anchor section with this id when present on the homepage */
  homeAnchorId?: string;
};

export type FieldSpec =
  | { key: string; label: string; type: "text" | "textarea" | "url" | "number" }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; type: "boolean" }
  | { key: string; label: string; type: "image" }
  | { key: string; label: string; type: "list"; itemFields: FieldSpec[] };

// Wrappers that ignore `data` for sections still driven by their own backing tables.
const Passthrough =
  (Comp: React.ComponentType): React.ComponentType<{ data: any }> =>
  () =>
    React.createElement(Comp);

const VideosGridSection: React.ComponentType<{ data: any }> = ({ data }) =>
  React.createElement(VideosSection, {
    limit: data?.limit ?? 6,
    heading: data?.heading,
    intro: data?.intro,
    showViewAll: data?.show_view_all ?? true,
  });

export const SECTION_REGISTRY: Record<string, SectionTypeDef> = {
  hero: {
    type: "hero",
    label: "Hero",
    description: "Full-screen homepage hero (uses site cover image).",
    component: Passthrough(HeroSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "home",
  },
  about_split: {
    type: "about_split",
    label: "About (split panel)",
    description: "The About section. Edit its content in the About tab.",
    component: Passthrough(AboutSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "about",
  },
  services: {
    type: "services",
    label: "Services",
    description: "Six service cards.",
    component: Passthrough(ServicesSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "services",
  },
  projects_grid: {
    type: "projects_grid",
    label: "Projects grid",
    description: "Portfolio grid with category filter.",
    component: Passthrough(ProjectsSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "projects",
  },
  awards_grid: {
    type: "awards_grid",
    label: "Awards grid",
    description: "Awards & achievements grid.",
    component: Passthrough(AwardsSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "awards",
  },
  videos_grid: {
    type: "videos_grid",
    label: "Videos grid",
    description: "Grid of videos managed in the Videos tab.",
    component: VideosGridSection,
    defaultData: { heading: "Films & Walkthroughs", intro: "Selected video works", limit: 6 },
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      { key: "intro", label: "Intro", type: "textarea" },
      { key: "limit", label: "Max videos", type: "number" },
    ],
    homeAnchorId: "videos",
  },
  contact_form: {
    type: "contact_form",
    label: "Contact form",
    description: "Contact info + message form.",
    component: Passthrough(ContactSection),
    defaultData: {},
    fields: [],
    homeAnchorId: "contact",
  },
  rich_text: {
    type: "rich_text",
    label: "Text block",
    description: "Heading + body paragraph.",
    component: RichTextSection,
    defaultData: { heading: "Section heading", body: "Write something here.", align: "left", eyebrow: "" },
    fields: [
      { key: "eyebrow", label: "Eyebrow (small caps)", type: "text" },
      { key: "heading", label: "Heading", type: "text" },
      { key: "body", label: "Body", type: "textarea" },
      {
        key: "align",
        label: "Alignment",
        type: "select",
        options: [
          { value: "left", label: "Left" },
          { value: "center", label: "Center" },
          { value: "right", label: "Right" },
        ],
      },
    ],
  },
  image: {
    type: "image",
    label: "Image",
    description: "Single image with optional caption.",
    component: ImageSection,
    defaultData: { image_url: "", alt: "", caption: "", aspect: "video", full_width: false },
    fields: [
      { key: "image_url", label: "Image", type: "image" },
      { key: "alt", label: "Alt text", type: "text" },
      { key: "caption", label: "Caption", type: "text" },
      {
        key: "aspect",
        label: "Aspect ratio",
        type: "select",
        options: [
          { value: "video", label: "16:9 (video)" },
          { value: "wide", label: "21:9 (cinema)" },
          { value: "square", label: "1:1 (square)" },
          { value: "tall", label: "3:4 (tall)" },
          { value: "auto", label: "Auto" },
        ],
      },
      { key: "full_width", label: "Full width (no side padding)", type: "boolean" },
    ],
  },
  gallery: {
    type: "gallery",
    label: "Image gallery",
    description: "Grid of images.",
    component: GallerySection,
    defaultData: { heading: "", items: [], columns: 3 },
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      {
        key: "columns",
        label: "Columns",
        type: "select",
        options: [
          { value: "2", label: "2 columns" },
          { value: "3", label: "3 columns" },
          { value: "4", label: "4 columns" },
        ],
      },
      {
        key: "items",
        label: "Images",
        type: "list",
        itemFields: [
          { key: "image_url", label: "Image", type: "image" },
          { key: "alt", label: "Alt text", type: "text" },
        ],
      },
    ],
  },
  cta: {
    type: "cta",
    label: "Call to action",
    description: "Heading + subheading + button.",
    component: CtaSection,
    defaultData: { heading: "Ready to start?", subheading: "Get in touch today.", button_label: "Contact", button_link: "/contact" },
    fields: [
      { key: "heading", label: "Heading", type: "text" },
      { key: "subheading", label: "Subheading", type: "textarea" },
      { key: "button_label", label: "Button label", type: "text" },
      { key: "button_link", label: "Button link", type: "text" },
    ],
  },
  spacer: {
    type: "spacer",
    label: "Spacer",
    description: "Vertical whitespace.",
    component: SpacerSection,
    defaultData: { height: "h-[10vh]" },
    fields: [
      {
        key: "height",
        label: "Height",
        type: "select",
        options: [
          { value: "h-[5vh]", label: "Small (5vh)" },
          { value: "h-[10vh]", label: "Medium (10vh)" },
          { value: "h-[20vh]", label: "Large (20vh)" },
        ],
      },
    ],
  },
};

export const SECTION_TYPES = Object.values(SECTION_REGISTRY);
