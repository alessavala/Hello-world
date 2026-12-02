"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShoppingBag, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiFetch, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { ShowcaseVideo } from "@/lib/types";

const CREATOR_FEATURES = [
  "Armá tu Creator Passport con tu historial real de campañas.",
  "Conectá tus redes y portfolio de TikTok e Instagram sin subir nada.",
  "Aplicá o recibí invitaciones directas de marcas.",
];

const BRAND_FEATURES = [
  "Descubrí creadores por nicho, marketplace y métricas reales.",
  "Publicá campañas y gestioná aplicaciones en un solo lugar.",
  "Guardá tus creadores favoritos y chateá sin salir de la plataforma.",
];

function ClientVideos({ videos }: { videos: ShowcaseVideo[] }) {
  const carousel = useRef<HTMLDivElement>(null);
  const [activeAudio, setActiveAudio] = useState<number | null>(null);

  useEffect(() => {
    const videos = Array.from(carousel.current?.querySelectorAll("video") ?? []);
    if (!("IntersectionObserver" in window)) {
      videos.forEach((video) => { void video.play().catch(() => {}); });
      return () => videos.forEach((video) => video.pause());
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
        const video = target as HTMLVideoElement;
        const index = videos.indexOf(video);
        if (isIntersecting && intersectionRatio >= 0.5) {
          void video.play().catch(() => {});
        } else {
          video.pause();
          video.muted = true;
          setActiveAudio((current) => current === index ? null : current);
        }
      });
    }, { threshold: [0, 0.5, 1] });
    videos.forEach((video) => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
    };
  }, []);

  function toggleSound(index: number) {
    const videos = Array.from(carousel.current?.querySelectorAll("video") ?? []);
    const selected = videos[index];
    if (!selected) return;
    const enable = selected.muted;
    videos.forEach((video) => { video.muted = true; });
    selected.muted = !enable;
    setActiveAudio(enable ? index : null);
    void selected.play().catch(() => {});
  }

  function move(direction: number) {
    const track = carousel.current;
    const item = track?.firstElementChild;
    if (!track || !item) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (item.getBoundingClientRect().width + gap), behavior: "smooth" });
  }

  return (
    <section aria-labelledby="client-videos-heading" className="mx-auto w-full max-w-[1400px] px-3 pb-16 sm:px-8">
      <h2 id="client-videos-heading" className="mb-5 text-center text-2xl font-bold tracking-tight sm:mb-7 sm:text-3xl">
        Los mejores videos de nuestros clientes
      </h2>
      <div ref={carousel} className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3.5">
        {videos.map((v, index) => (
          <div key={v.id} className="relative aspect-[9/16] min-w-0 shrink-0 grow-0 basis-[calc((100%_-_16px)/3)] snap-start overflow-hidden rounded-xl bg-black/5 sm:basis-[calc((100%_-_42px)/4)] sm:rounded-[18px]">
            <video
              src={mediaUrl(v.fileUrl)}
              muted={activeAudio !== index}
              loop
              playsInline
              preload="metadata"
              aria-label={v.title}
              onClick={() => toggleSound(index)}
              className="block h-full w-full cursor-pointer object-cover"
            />
            <button
              type="button"
              onClick={() => toggleSound(index)}
              aria-label={activeAudio === index ? `Silenciar video ${index + 1}` : `Activar sonido del video ${index + 1}`}
              aria-pressed={activeAudio === index}
              className="absolute bottom-1.5 right-1.5 z-10 flex size-7 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70 sm:bottom-3 sm:right-3 sm:size-9"
            >
              {activeAudio === index ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-4 sm:hidden">
        <button type="button" aria-label="Video anterior" onClick={() => move(-1)} className="flex size-10 items-center justify-center rounded-full hover:bg-foreground/5">
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" aria-label="Video siguiente" onClick={() => move(1)} className="flex size-10 items-center justify-center rounded-full hover:bg-foreground/5">
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [videos, setVideos] = useState<ShowcaseVideo[]>([]);

  useEffect(() => {
    // Sending an already-authenticated visitor straight to the app is what
    // this effect does - not something derivable from render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!isLoading && user) router.replace("/creators");
  }, [isLoading, user, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading the carousel on mount is what this effect does
    apiFetch<ShowcaseVideo[]>("/showcase-videos").then(setVideos).catch(() => {});
  }, []);

  if (isLoading || user) return null;

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      {/* Decorative aurora blobs - purely visual, sit behind everything and never intercept clicks. */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-32 size-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-24 top-40 size-80 rounded-full bg-chart-5/20 blur-3xl" />
        <div className="absolute left-1/3 top-96 size-96 rounded-full bg-chart-4/10 blur-3xl" />
      </div>

      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <div className="flex items-center gap-6">
          <Logo />
          <Link href="/blog" className="hidden text-sm font-medium text-muted hover:text-foreground sm:block">
            Blog
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost">Iniciar sesión</Button>
          </Link>
          <Link href="/register">
            <Button variant="secondary">Crear cuenta</Button>
          </Link>
        </div>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center px-4 py-16 text-center sm:py-24"
      >
        <Badge variant="gradient" className="mb-4 px-4 py-1.5">
          <ShoppingBag className="size-3.5" />
          Amazon · Mercado Libre · TikTok Shop
        </Badge>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          El marketplace donde marcas y creadores hacen match para vender más.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Conectá con el creador o la marca correcta para tus campañas de afiliados, con reputación real, chat integrado y
          cero vueltas.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/register?role=CREATOR">
            <Button size="lg" className="w-full sm:w-auto">
              Soy creador de contenido
              <ArrowRight />
            </Button>
          </Link>
          <Link href="/register?role=BRAND">
            <Button size="lg" variant="secondary" className="w-full sm:w-auto">
              Soy una marca
            </Button>
          </Link>
        </div>
      </motion.section>

      {videos.length > 0 && <ClientVideos videos={videos} />}

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
        className="mx-auto grid w-full max-w-5xl gap-6 px-4 pb-20 sm:grid-cols-2 sm:px-8"
      >
        <Card className="relative overflow-hidden p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-chart-5/10 blur-2xl" />
          <Badge variant="pink" className="mb-4">
            Para creadores
          </Badge>
          <ul className="flex flex-col gap-3 text-sm">
            {CREATOR_FEATURES.map((f) => (
              <li key={f} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-chart-5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="relative overflow-hidden p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-success/10 blur-2xl" />
          <Badge variant="success" className="mb-4">
            Para marcas
          </Badge>
          <ul className="flex flex-col gap-3 text-sm">
            {BRAND_FEATURES.map((f) => (
              <li key={f} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </Card>
      </motion.section>

      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted sm:px-8">
        creator.hub · Marketplace P2P de marcas y creadores
      </footer>
    </main>
  );
}
