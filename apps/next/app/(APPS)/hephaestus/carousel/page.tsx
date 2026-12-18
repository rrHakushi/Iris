"use client"

import * as React from "react"
import {
  Button,
  ButtonGroup,
  Card,
  CardContent,
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  Separator,
} from "@NamelessLiberty/hephaestus"
import type { CarouselApi, CarouselOrientation } from "@NamelessLiberty/hephaestus"

const SLIDES = [
  { id: 1, title: "Slide 1", subtitle: "Design tokens & themes" },
  { id: 2, title: "Slide 2", subtitle: "Zero external carousel dependencies" },
  { id: 3, title: "Slide 3", subtitle: "Keyboard & touch scroll-snap" },
  { id: 4, title: "Slide 4", subtitle: "RTL-aware navigation arrows" },
  { id: 5, title: "Slide 5", subtitle: "Imperative CarouselApi control" },
]

function CarouselPlayground() {
  const [orientation, setOrientation] =
    React.useState<CarouselOrientation>("horizontal")
  const [loop, setLoop] = React.useState(false)
  const [api, setApi] = React.useState<CarouselApi | null>(null)

  return (
    <section className="space-y-4 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ButtonGroup size="xs" attached>
          {(["horizontal", "vertical"] as const).map((dir) => (
            <Button
              key={dir}
              variant={orientation === dir ? "primary" : "outline"}
              onClick={() => setOrientation(dir)}
            >
              {dir}
            </Button>
          ))}
        </ButtonGroup>

        <div className="flex items-center gap-2">
          <Button
            size="xs"
            variant={loop ? "primary" : "outline"}
            onClick={() => setLoop((prev) => !prev)}
          >
            Loop: {loop ? "On" : "Off"}
          </Button>
          <Button size="xs" variant="outline" onClick={() => api?.scrollTo(0)}>
            Reset to 1
          </Button>
        </div>
      </div>

      <div className="flex justify-center py-8">
        <Carousel
          orientation={orientation}
          opts={{ loop }}
          setApi={setApi}
          className={
            orientation === "horizontal" ? "w-full max-w-md" : "w-full max-w-xs"
          }
        >
          <CarouselContent
            viewportClassName={orientation === "vertical" ? "h-44" : undefined}
          >
            {SLIDES.map((slide) => (
              <CarouselItem key={slide.id}>
                <Card className="h-44 justify-center">
                  <CardContent className="space-y-1 text-center">
                    <p className="font-heading text-2xl font-bold text-(--color-primary-vibrant)">
                      {slide.title}
                    </p>
                    <p className="text-xs text-(--color-grey-vibrant)">
                      {slide.subtitle}
                    </p>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
          <CarouselDots />
        </Carousel>
      </div>
    </section>
  )
}

export default function CarouselPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-1 text-start">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Carousel
        </h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Smooth scroll-snap carousel with <code>CarouselContent</code>,{" "}
          <code>CarouselItem</code>, <code>CarouselPrevious</code>,{" "}
          <code>CarouselNext</code>, and <code>CarouselDots</code>.
        </p>
      </header>

      <CarouselPlayground />

      <Separator />

      <section className="space-y-3 rounded-(--radius-lg) border border-(--border) bg-(--surface) p-5">
        <h3 className="font-heading text-base font-semibold text-start">
          Multi-column Slides
        </h3>
        <div className="px-10">
          <Carousel opts={{ align: "start" }} className="w-full">
            <CarouselContent>
              {SLIDES.map((slide) => (
                <CarouselItem
                  key={slide.id}
                  className="basis-full sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]"
                >
                  <Card variant="filled" size="s" className="h-28 justify-center">
                    <CardContent className="text-center">
                      <p className="font-heading text-lg font-semibold">
                        {slide.title}
                      </p>
                      <p className="text-xs text-(--color-grey-vibrant)">
                        {slide.subtitle}
                      </p>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      </section>
    </div>
  )
}
