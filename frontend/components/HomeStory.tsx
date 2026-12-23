import { MicVocal } from 'lucide-react'
import type { Site } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { Action, Label, TextLink } from './ui'
import { Signal } from './Signal'
import './story.css'

export function HomeStory({ site }: { site: Site }) {
  return (
    <>
      <section className="team-break">
        <div className="wrap grid12">
          <div className="break-visual" aria-hidden="true">
            <Signal />
            <MicVocal size={80} strokeWidth={1.2} />
          </div>
          <div data-reveal="sequence">
            <Label>Between shifts</Label>
            <h2>{site.home.careers}</h2>
            <p className="lead">
              How fast can you say a tongue twister with a microphone in front of you? Our {site.city} team
              gave it a try. Meet the people behind the headsets.
            </p>
            <div className="actions">
              <Action href="/about#life-at-callco" secondary>Life at {brandName(site)}</Action>
              <TextLink href="/careers">Find your role</TextLink>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap section closer" data-reveal>
        <h2>{site.home.closing}</h2>
        <p className="lead">
          Tell us who you need to reach, when they expect a call and where you would like our
          part of the conversation to end.
        </p>
        <Action href="/contact">Send a campaign brief</Action>
      </section>
    </>
  )
}
