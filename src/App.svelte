<script lang="ts">
  import AppRoot from '$src/features/settings/AppRoot.svelte';
  import AutoUpdate from '$src/app/AutoUpdate.svelte';
  import SplashScreen from '$src/app/SplashScreen.svelte';

  // AppRoot stays mounted underneath so the backend starts loading during
  // the splash; the splash only overlays it and unmounts itself after ~4.8s.
  let splashDone = $state(false);
</script>

<AutoUpdate />

<!-- MELOFY application UI -->
<AppRoot />

{#if !splashDone}
  <SplashScreen onfinish={() => (splashDone = true)} />
{/if}
