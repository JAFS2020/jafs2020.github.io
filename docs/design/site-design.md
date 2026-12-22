# Site design

## Context

```mermaid
flowchart LR
  recruiter([Recruiter]) --> site[Portfolio<br/>static site]
  interviewer([Technical interviewer]) --> site
  site --> code[Code on GitHub]
  site --> payments[Cauce Payments]
```

## Parts

```mermaid
flowchart TB
  subgraph features[Features]
    story[Story<br/>3D, loads later]
    scene[Scene<br/>flat version]
    systems[Systems<br/>enrollment, modernization]
    sections[Skills, experience, code]
  end
  content[Content<br/>all the words]
  domain[Domain<br/>rules in plain TypeScript]
  story --> domain
  scene --> domain
  systems --> domain
  features --> content
```

The domain cannot import Angular or Three.js, and the linter enforces it. That is why the rules are tested in milliseconds and the 3D and flat versions always agree.

## How a drawing moves

```mermaid
sequenceDiagram
  participant Clock
  participant Domain
  participant Signals
  participant CSS
  Note over Clock: Runs only while the drawing is on screen
  Clock->>Domain: One tick
  Domain-->>Signals: A new state, never a changed one
  Signals->>CSS: Start and end of each flight
  CSS->>CSS: Draws the arc without JavaScript
```

## Publication

```mermaid
flowchart LR
  push[Push to main] --> checks[Format, documents, lint,<br/>unit and browser tests]
  checks -->|all pass| pages[GitHub Pages]
  checks -->|one fails| stop[Nothing is published]
```
