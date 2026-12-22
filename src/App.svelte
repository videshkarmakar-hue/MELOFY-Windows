<script lang="ts">
  import AppRoot from '$src/features/settings/AppRoot.svelte';
  import AutoUpdate from '$src/app/AutoUpdate.svelte';

  let mandatoryUpdate = $state(false);
</script>

<AutoUpdate bind:mandatoryUpdate />

<!-- MELOFY application UI -->
{#if !mandatoryUpdate}
  <AppRoot />
{/if}
