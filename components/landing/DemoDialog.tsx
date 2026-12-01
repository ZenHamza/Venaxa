"use client";

import { PlayCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * "Watch Demo" opens a video modal. No demo video exists yet, so the frame shows a holding
 * state; drop the file in /public and set DEMO_VIDEO_SRC to switch it on.
 */
const DEMO_VIDEO_SRC: string | null = null;

export function DemoDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" variant="outline" className="border-white/15 bg-white/[0.03] backdrop-blur">
          <PlayCircle className="size-5" />
          Watch Demo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl gap-0 p-0">
        <DialogTitle className="sr-only">Venaxa product demo</DialogTitle>
        <DialogDescription className="sr-only">A short walkthrough of the Venaxa dashboard.</DialogDescription>
        <div className="aspect-video w-full bg-black">
          {DEMO_VIDEO_SRC ? (
            <video src={DEMO_VIDEO_SRC} controls autoPlay playsInline className="size-full" />
          ) : (
            <div className="grid size-full place-items-center bg-[radial-gradient(60%_60%_at_50%_40%,rgba(198,244,50,0.12),transparent_70%)]">
              <div className="flex flex-col items-center gap-3 px-6 text-center">
                <span className="grid size-14 place-items-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                  <PlayCircle className="size-7" />
                </span>
                <p className="text-base font-semibold text-foreground">The demo video is on its way</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  In the meantime, create an account and explore the dashboard yourself.
                </p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
