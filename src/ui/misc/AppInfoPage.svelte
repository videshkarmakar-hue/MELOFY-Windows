<script lang="ts">
  import WaveEntrance from '$src/ui/theme/WaveEntrance.svelte';

  const OFFERS = [
    {
      title: 'Minimalist Design',
      text: 'Experience a clean, modern, and visually elegant interface.',
    },
    {
      title: 'Music Streaming',
      text: 'Discover and enjoy music through a convenient streaming experience.',
    },
    {
      title: 'Seamless Navigation',
      text: 'Explore your music with simple, intuitive, and smooth navigation.',
    },
    {
      title: 'Personal Music Experience',
      text: 'Enjoy your favorite tracks and create a listening experience that reflects your taste.',
    },
    {
      title: 'Clean Listening Environment',
      text: 'A thoughtfully designed interface that keeps your focus on the music.',
    },
    {
      title: 'Modern User Experience',
      text: 'Enjoy an elegant combination of simplicity, performance, and usability.',
    },
    {
      title: 'Spotify & YouTube Music Alternative',
      text: 'Experience a different approach to everyday music streaming.',
    },
  ];
</script>

<div data-lw="app-info-page" class="mx-auto w-full max-w-[760px] px-6 pt-[28px] pb-16 md:px-8">
  <WaveEntrance index={0}>
    <header class="flex flex-col items-center text-center">
      <img
        src="/melofy-logo.png"
        alt="MELOFY"
        width="88"
        height="88"
        class="h-[88px] w-[88px] rounded-[22px] object-cover"
        draggable="false"
      />
      <div class="mt-5 text-[10.5px] font-bold tracking-[1.4px] text-[var(--lw-text-tertiary)] uppercase">
        App Info
      </div>
      <h1 class="mt-1.5 text-[26px] leading-[1.15] font-bold tracking-[-0.5px] text-[var(--lw-text-primary)]">
        About MELOFY
      </h1>
      <p class="mt-2 text-[13.5px] font-medium text-[var(--lw-accent-ink)]">
        MELOFY — Music, Simplified.
      </p>
    </header>
  </WaveEntrance>

  <WaveEntrance index={1}>
    <section class="mt-8 space-y-4 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
      <p>
        Welcome to MELOFY, a modern music streaming experience designed for music lovers who
        appreciate simplicity, elegance, and uninterrupted musical enjoyment.
      </p>
      <p>
        MELOFY brings a fresh approach to music streaming with a clean, minimalist interface and a
        thoughtfully designed listening experience. Built for those who want an alternative to
        traditional music streaming platforms like Spotify and YouTube Music, MELOFY focuses on
        simplicity, smooth navigation, and a distraction-free musical environment.
      </p>
      <p>
        Discover music, explore different sounds, enjoy your favorite tracks, and make every
        listening moment more meaningful — all through one beautifully designed application.
      </p>
    </section>
  </WaveEntrance>

  <WaveEntrance index={2}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        What MELOFY Offers
      </h2>
      <div class="mt-4 border-t border-[var(--lw-divider)]">
        {#each OFFERS as item (item.title)}
          <div class="flex flex-col gap-0.5 border-b border-[var(--lw-divider)] py-3.5 sm:flex-row sm:gap-6">
            <div class="shrink-0 text-[13.5px] font-semibold text-[var(--lw-text-primary)] sm:w-[230px]">
              {item.title}
            </div>
            <p class="text-[13px] leading-[1.65] text-[var(--lw-text-secondary)]">{item.text}</p>
          </div>
        {/each}
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={3}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        Our Philosophy
      </h2>
      <p class="mt-4 text-[15px] leading-[1.7] font-medium text-[var(--lw-text-primary)]">
        At MELOFY, we believe music deserves an experience as beautiful as the sound itself.
      </p>
      <p class="mt-3 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        Our philosophy is simple: remove unnecessary complexity, embrace minimalist design, and make
        music the center of everything. We aim to create a comfortable and enjoyable space where
        discovering and listening to music feels effortless.
      </p>
      <h3 class="mt-6 text-[14px] font-semibold tracking-[-0.1px] text-[var(--lw-text-primary)]">
        Music Without Complexity.
      </h3>
      <p class="mt-2 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        Whether you're enjoying your favorite songs, discovering new music, or simply looking for a
        cleaner alternative to conventional streaming platforms, MELOFY is designed to make every
        listening session special.
      </p>
    </section>
  </WaveEntrance>

  <WaveEntrance index={4}>
    <footer class="mt-12 border-t border-[var(--lw-divider)] pt-8 text-center">
      <p class="text-[14px] font-semibold tracking-[-0.1px] text-[var(--lw-text-primary)]">
        MELOFY — Feel the Music. Embrace the Simplicity.
      </p>
      <p class="mt-2 text-[11px] font-semibold tracking-[1.4px] text-[var(--lw-text-tertiary)] uppercase">
        Listen. Discover. Feel.
      </p>
    </footer>
  </WaveEntrance>
</div>
