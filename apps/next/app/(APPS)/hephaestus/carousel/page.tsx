"use client"

import * as React from "react"
import { Button, ButtonGroup, Card, CardContent, Carousel, CarouselContent, CarouselDots, CarouselItem, CarouselNext, CarouselPrevious, Separator } from "@NamelessLiberty/hephaestus"
import type { CarouselApi, CarouselOrientation } from "@NamelessLiberty/hephaestus"

const SLIDES = [
  { id: 1, title: "Slide 1", subtitle: "Design tokens & themes" },
  { id: 2, title: "Slide 2", subtitle: "Zero external carousel dependencies" },
  { id: 3, title: "Slide 3", subtitle: "Keyboard & touch scroll-snap" },
  { id: 4, title: "Slide 4", subtitle: "RTL-aware navigation arrows" },
  { id: 5, title: "Slide 5", subtitle: "Imperative CarouselApi control" },
]

function CarouselPlayground() {
  const [orientation, setOrientation] = React.useState<CarouselOrientation>("horizontal")
  const [loop, setLoop] = React.useState(false)
  const [api, setApi] = React.useState<CarouselApi | null>(null)

  return (
    <section className="space-y-4 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
      <div className="gap-3 flex flex-wrap items-center justify-between">
        <ButtonGroup size="xs" attached>
          {(["horizontal", "vertical"] as const).map((dir) => (
            <Button key={dir} variant={orientation === dir ? "primary" : "outline"} onClick={() => setOrientation(dir)}>
              {dir}
            </Button>
          ))}
        </ButtonGroup>

        <div className="gap-2 flex items-center">
          <Button size="xs" variant={loop ? "primary" : "outline"} onClick={() => setLoop((prev) => !prev)}>
            Loop: {loop ? "On" : "Off"}
          </Button>
          <Button size="xs" variant="outline" onClick={() => api?.scrollTo(0)}>
            Reset to 1
          </Button>
        </div>
      </div>

      <div className="py-8 flex justify-center">
        <Carousel orientation={orientation} opts={{ loop }} setApi={setApi} className={orientation === "horizontal" ? "max-w-md w-full" : "max-w-xs w-full"}>
          <CarouselContent viewportClassName={orientation === "vertical" ? "h-44" : undefined}>
            {SLIDES.map((slide) => (
              <CarouselItem key={slide.id}>
                <Card className="h-44 justify-center">
                  <CardContent className="space-y-1 text-center">
                    <p className="text-2xl font-bold font-heading text-(--color-primary-vibrant)">{slide.title}</p>
                    <p className="text-xs text-(--color-grey-vibrant)">{slide.subtitle}</p>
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
    <div className="max-w-4xl space-y-6 p-6 mx-auto">
      <header className="space-y-1 text-start">
        <h2 className="text-2xl font-bold tracking-tight font-heading">Carousel</h2>
        <p className="text-sm text-(--color-grey-vibrant)">
          Smooth scroll-snap carousel with <code>CarouselContent</code>, <code>CarouselItem</code>, <code>CarouselPrevious</code>, <code>CarouselNext</code>, and <code>CarouselDots</code>.
        </p>
      </header>

      <CarouselPlayground />

      <Separator />

      <section className="space-y-3 p-5 rounded-(--radius-lg) border border-(--border) bg-(--surface)">
        <h3 className="text-base font-semibold text-start font-heading">Multi-column Slides</h3>
        <div className="px-10">
          <Carousel opts={{ align: "start" }} className="w-full">
            <CarouselContent>
              {SLIDES.map((slide) => (
                <CarouselItem key={slide.id} className="sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)] basis-full">
                  <Card variant="filled" size="s" className="h-28 justify-center">
                    <CardContent className="text-center">
                      <p className="text-lg font-semibold font-heading">{slide.title}</p>
                      <p className="text-xs text-(--color-grey-vibrant)">{slide.subtitle}</p>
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
