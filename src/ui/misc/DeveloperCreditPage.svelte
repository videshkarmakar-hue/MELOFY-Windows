<script lang="ts">
  import WaveEntrance from '$src/ui/theme/WaveEntrance.svelte';

  const PHILOSOPHY = [
    { title: 'Innovation', text: 'Exploring creative ideas and implementing meaningful solutions.' },
    { title: 'Simplicity', text: 'Keeping the experience intuitive, accessible, and easy to navigate.' },
    { title: 'Performance', text: 'Prioritizing efficiency, stability, and smooth operation.' },
    { title: 'User Experience', text: 'Making every interaction thoughtful and convenient.' },
    { title: 'Continuous Improvement', text: 'Refining existing features and introducing valuable enhancements.' },
  ];

  const INFO = [
    { label: 'Developer', value: 'Videsh Karmakar' },
    { label: 'Professional Role', value: 'Independent App Developer · Founder · UI/UX Designer' },
    {
      label: 'Contribution',
      value: 'Conceptualization · Creative Direction · UI/UX Design · Application Development · Optimization · Maintenance',
    },
    { label: 'Development Philosophy', value: 'Innovation, Quality, Simplicity & Continuous Improvement' },
  ];
</script>

<div data-lw="developer-credit-page" class="mx-auto w-full max-w-[760px] px-6 pt-[28px] pb-16 md:px-8">
  <WaveEntrance index={0}>
    <header class="flex flex-col items-center text-center">
      <img
        src="/developer-credit.png"
        alt="Videsh Karmakar"
        width="1106"
        height="622"
        class="aspect-[1106/622] w-full max-w-[420px] rounded-[18px] object-cover"
        draggable="false"
      />
      <div class="mt-6 text-[10.5px] font-bold tracking-[1.4px] text-[var(--lw-text-tertiary)] uppercase">
        Developer Credits
      </div>
      <h1 class="mt-1.5 text-[26px] leading-[1.15] font-bold tracking-[-0.5px] text-[var(--lw-text-primary)]">
        Designed, Developed &amp; Maintained By
      </h1>
      <p class="mt-2 text-[18px] font-semibold tracking-[-0.2px] text-[var(--lw-accent-ink)]">
        Videsh Karmakar
      </p>
      <p class="mt-1 text-[12.5px] text-[var(--lw-text-secondary)]">
        Independent Developer · Founder · Creative Technologist
      </p>
    </header>
  </WaveEntrance>

  <WaveEntrance index={1}>
    <section class="mt-8 space-y-4 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
      <p>
        This application is proudly conceptualized, designed, developed, and maintained by Videsh
        Karmakar, driven by a passion for technology, innovation, creativity, and the development of
        meaningful digital experiences.
      </p>
      <p>
        Behind every feature, every interface, and every detail lies a commitment to delivering an
        application that combines modern aesthetics, intelligent functionality, and a seamless user
        experience.
      </p>
    </section>
  </WaveEntrance>

  <WaveEntrance index={2}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        About the Development
      </h2>
      <div class="mt-4 space-y-4 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        <p>
          The vision behind this project is to transform ideas into practical, reliable, and
          user-friendly digital solutions. Every aspect of the application has been approached with
          careful consideration of usability, functionality, interface design, performance, and
          accessibility.
        </p>
        <p>
          From the initial concept and creative direction to implementation and continuous
          refinement, the development process reflects a dedication to quality, simplicity, and
          innovation.
        </p>
        <p>
          Special attention is given to creating a clean and intuitive interface, optimizing
          application performance, improving responsiveness, and maintaining compatibility across
          different devices and screen sizes.
        </p>
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={3}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        Design Philosophy &amp; Creative Vision
      </h2>
      <p class="mt-4 text-[14px] leading-[1.7] font-medium text-[var(--lw-text-primary)]">
        Great software is not simply about functionality; it is about creating an experience that
        feels natural, meaningful, and enjoyable.
      </p>
      <p class="mt-3 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        The design philosophy behind this project revolves around:
      </p>
      <div class="mt-4 border-t border-[var(--lw-divider)]">
        {#each PHILOSOPHY as item (item.title)}
          <div class="flex flex-col gap-0.5 border-b border-[var(--lw-divider)] py-3.5 sm:flex-row sm:gap-6">
            <div class="shrink-0 text-[13.5px] font-semibold text-[var(--lw-text-primary)] sm:w-[200px]">
              {item.title}
            </div>
            <p class="text-[13px] leading-[1.65] text-[var(--lw-text-secondary)]">{item.text}</p>
          </div>
        {/each}
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={4}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        Development Commitment
      </h2>
      <div class="mt-4 space-y-4 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        <p>
          Development does not end with the initial release. It is an ongoing journey of learning,
          improving, refining, and evolving.
        </p>
        <p>
          Future improvements, feature enhancements, compatibility updates, security considerations,
          performance optimizations, and bug fixes remain important parts of the development vision.
        </p>
        <p>
          The ultimate objective is to maintain an application that continues to evolve alongside
          technology and user expectations.
        </p>
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={5}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        A Personal Message from the Developer
      </h2>
      <div class="mt-4 space-y-4 text-[13.5px] leading-[1.75] text-[var(--lw-text-secondary)]">
        <p>
          Every great project starts with an idea. Transforming that idea into something real
          requires creativity, determination, patience, dedication, and countless hours of continuous
          effort.
        </p>
        <p>
          This application represents more than just lines of code or a digital product. It
          represents a journey of learning, independent development, creative exploration, and the
          determination to turn imagination into reality.
        </p>
        <p>
          As an independent developer, I believe that every small improvement contributes to
          something greater. My commitment is to keep learning, keep creating, and keep making this
          application better with every new update.
        </p>
        <p class="font-medium text-[var(--lw-text-primary)]">
          To everyone who has downloaded, explored, supported, and trusted this application — Thank
          You!
        </p>
        <p>
          Your support, appreciation, and valuable feedback provide the motivation to continue
          building, improving, and innovating.
        </p>
        <p>I sincerely appreciate being part of your digital experience.</p>
        <p class="font-medium text-[var(--lw-text-primary)]">
          Built with Passion. Crafted with Creativity. Driven by Innovation.
        </p>
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={6}>
    <section class="mt-10">
      <h2 class="text-[11px] font-bold tracking-[1.3px] text-[var(--lw-text-tertiary)] uppercase">
        Developer Information
      </h2>
      <div class="mt-4 border-t border-[var(--lw-divider)]">
        {#each INFO as item (item.label)}
          <div class="flex flex-col gap-0.5 border-b border-[var(--lw-divider)] py-3.5 sm:flex-row sm:gap-6">
            <div class="shrink-0 text-[13.5px] font-semibold text-[var(--lw-text-primary)] sm:w-[200px]">
              {item.label}
            </div>
            <p class="text-[13px] leading-[1.65] text-[var(--lw-text-secondary)]">{item.value}</p>
          </div>
        {/each}
      </div>
    </section>
  </WaveEntrance>

  <WaveEntrance index={7}>
    <footer class="mt-12 border-t border-[var(--lw-divider)] pt-8 text-center">
      <p class="text-[11px] font-bold tracking-[1.4px] text-[var(--lw-text-tertiary)] uppercase">
        A Creation by Videsh Karmakar
      </p>
      <p class="mt-2 text-[12.5px] text-[var(--lw-text-secondary)]">
        © 2026 Videsh Karmakar. All Rights Reserved.
      </p>
      <p class="mt-2 text-[13px] font-medium text-[var(--lw-text-primary)]">
        Thank you for being a part of this journey.
      </p>
    </footer>
  </WaveEntrance>
</div>
