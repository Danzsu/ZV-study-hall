// Components available to every note without an import (zv-hub's MDX vocabulary).
// Labs are imported inside the .mdx files themselves, so they can hydrate with client:visible.
import Attachment from './Attachment.astro'
import Block from './Block.astro'
import Callout from './Callout.astro'
import Card from './Card.astro'
import Diagram from './Diagram.astro'
import ExamExample from './ExamExample.astro'
import Figure from './Figure.astro'
import FrameSequence from './FrameSequence.astro'
import LessonLink from './LessonLink.astro'
import Reveal from './Reveal.astro'
import SourceLink from './SourceLink.astro'
import Sources from './Sources.astro'
import Summary from './Summary.astro'
import Term from './Term.astro'
import TopicGlossary from './TopicGlossary.astro'
import Video from './Video.astro'

export const mdxComponents = {
  Attachment, Block, Callout, Card, Diagram, ExamExample, Figure, FrameSequence, LessonLink, Reveal, SourceLink, Sources, Summary, Term, TopicGlossary, Video,
}
