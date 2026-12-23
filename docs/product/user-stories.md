# User stories

People: the **recruiter** has one minute, the **technical interviewer** looks for proof, and the **visitor** may use a phone, a keyboard or another language.

Each story names the test that proves it. If the test disappears, the build fails.

## 1. Understand it in seconds

As a recruiter, I want to see what this person does without reading a page of text.

- Proof: `tells the story while scrolling, then lets the visitor play`

## 2. See that failure is handled

As a technical interviewer, I want to stop a service and see what happens to the payments.

- Given a stopped service, when payments arrive, then they wait and none is lost.
- Proof: `introduces each service and blocks a second charge`
- Proof: `never loses or double charges a payment under random failures`

## 3. See that it grows and shrinks

As a technical interviewer, I want to send a crowd and watch the servers react.

- Proof: `starts servers for a crowd and stops them when it leaves`
- Proof: `never loses an exam and never counts one twice`

## 4. Replace an old system without stopping

As a technical interviewer, I want to move one part, and go back, while requests keep arriving.

- Proof: `moves an old system one part at a time`
- Proof: `answers every request at every step`

## 5. Check the code

As a technical interviewer, I want to read real code, not a picture of it.

- Proof: `shows real code from the repository`

## 6. Know where each skill was used

As a recruiter, I want to choose a technology and see the experience behind it.

- Proof: `shows where a skill was used`

## 7. Try a real system at once

As a recruiter, I want to open something that works from the first screen.

- Proof: `offers the payment console first, in both versions`

As a recruiter, I want to go from each drawing to the real system.

- Proof: `each drawing opens its real system`

## 8. Know how AI is used

As a technical interviewer, I want to see who decides, the person or the AI.

- Proof: `shows how mistakes of the AI are caught`

## 9. Use it my way

As a visitor, I want it to work on my phone, with less movement and in my language.

- Proof: `fits the screen width`
- Proof: `throws requests and students only when motion is welcome`
- Proof: `has no detectable accessibility problems`
- Proof: `keeps working after the browser translates the page`
