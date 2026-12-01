# Spec: Web UI

## Goal
A visual interface for GitSeance with two main views: the Cemetery (repo overview) and the Seance Room (interactive ghost conversation).

## Requirements

### Cemetery View
1. SVG/Canvas visualization of the repository as a graveyard
2. Each departed contributor is a tombstone, sized by their code ownership
3. Tombstones show: name, date range, commit count, top files
4. "Cursed files" highlighted with a glow effect (files where ALL authors departed)
5. Click a tombstone to enter the Seance Room for that ghost
6. Responsive layout, works on mobile

### Seance Room View
1. Dark, atmospheric UI with Ouija board aesthetic
2. Text input for asking the ghost questions
3. Ghost's answer appears letter by letter with typing animation
4. Each citation is a clickable link to the commit on GitHub
5. Confidence indicator (candle brightness: high = bright, low = dim, silent = out)
6. Ghost's voice card shown as a "spirit profile" sidebar

### Technical
- Next.js 14+ with App Router
- Tailwind CSS for styling
- Framer Motion for animations
- Web Speech API for optional TTS of ghost responses
- Server-side rendering for the cemetery, client-side for seance interaction

### Demo Repositories
- Pre-indexed: 2-3 popular public repos with known departed contributors
- User can paste a GitHub URL to analyze their own repo (stretch goal)

## Tasks
- [ ] Set up Next.js project with Tailwind and Framer Motion
- [ ] Implement Cemetery layout with SVG tombstones
- [ ] Implement Seance Room UI
- [ ] Add typing animation for ghost responses
- [ ] Add citation links
- [ ] Add Web Speech TTS toggle
- [ ] Deploy to Vercel
- [ ] Pre-index demo repositories
