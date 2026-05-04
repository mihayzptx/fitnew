"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BarChart3,
  Home,
  Settings2,
  Dumbbell,
  UtensilsCrossed,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { NLLogBar } from "@/components/nl-log-bar";

type TabItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

const tabs: TabItem[] = [
  { href: "/", label: "Home", icon: <Home size={20} /> },
  { href: "/workout", label: "Workout", icon: <Dumbbell size={20} /> },
  {
    href: "/nutrition",
    label: "Nutrition",
    icon: <UtensilsCrossed size={20} />
  },
  { href: "/progress", label: "Progress", icon: <BarChart3 size={20} /> },
  { href: "/settings", label: "Settings", icon: <Settings2 size={20} /> }
];

export function AppShell({
  children,
  activePath = "/"
}: {
  children: React.ReactNode;
  activePath?: string;
}) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col">
      <main className="flex-1 px-4 pb-52 pt-4">{children}</main>
      <NLLogBar />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md px-3 pb-3">
        <div className="pointer-events-auto rounded-[1.75rem] border border-border bg-surface/95 p-2 backdrop-blur-xl">
          <nav className="grid grid-cols-5 gap-1">
            {tabs.map((tab) => {
              const active = activePath === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] transition duration-200",
                    active
                      ? "bg-accent/10 text-accent"
                      : "text-muted hover:bg-black/5 dark:hover:bg-white/5"
                  )}
                >
                  <span>{tab.icon}</span>
                  <span className={active ? "font-medium" : "sr-only"}>
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}

export function LandingHero() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">Premium mobile-first recomposition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Fitplan
          </h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <Sparkles size={12} /> AI inside every screen
        </Badge>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Your 10-week program starts here</CardTitle>
            <CardDescription>
              Local-first storage, invisible AI memory, and one-tap logging.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full">Get started</Button>
            <p className="text-center text-xs text-muted">
              Optimized for thumb reach and zero-friction logging.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
