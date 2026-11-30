import { createFileRoute } from "@tanstack/react-router";
import LandingPage from "@/components/landing/LandingPage";

// Product landing page, the front door at /. The console Overview lives at /overview. Client-rendered like the console: it uses scroll and
// pointer APIs, and reads live demo data for its radar and console preview.
export const Route = createFileRoute("/")({
  ssr: false,
  component: LandingPage,
  head: () => ({
    meta: [
      { title: "SkyGuard Voice — Is it a cyclone, or a dusty sensor?" },
      {
        name: "description",
        content:
          "SkyGuard Voice phones the caretaker beside a remote weather station, in Hindi, Marathi, Tamil or English, and turns their answer into a decision officers can trust.",
      },
    ],
  }),
});
