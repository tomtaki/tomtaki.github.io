<script lang="ts">
  import type { SpotId } from '../../potluck/menu';

  // A place on the table: a thin outline until someone claims it, then a paper
  // plate with a line drawing of the food.
  let { kind, filled = false, claimable = false }: { kind: SpotId; filled?: boolean; claimable?: boolean } =
    $props();
</script>

<svg viewBox="0 0 120 120" aria-hidden="true" class:filled>
  <circle class="rim" cx="60" cy="60" r="57" />
  {#if claimable}
    <path d="M60 46v28M46 60h28" />
  {:else if filled}
    <circle cx="60" cy="60" r="45" />
    {#if kind === 'starter'}
      <circle cx="60" cy="60" r="19" />
      <circle cx="60" cy="60" r="15" />
      <path d="M51 60q4.5-6 9 0t9 0" />
      {#each [0, 60, 120, 180, 240, 300] as turn}
        <path d="M60 22l8 14H52z" transform="rotate({turn} 60 60)" />
      {/each}
    {:else if kind === 'veg'}
      {#each [0, 45, 90, 135, 180, 225, 270, 315] as turn}
        <path d="M60 52C48 44 50 30 60 23c10 7 12 21 0 29zV30" transform="rotate({turn} 60 60)" />
      {/each}
      <circle cx="60" cy="60" r="5" />
    {:else if kind === 'starch'}
      {#each [[44, 49], [76, 49], [60, 76]] as [cx, cy]}
        <circle {cx} {cy} r="15.5" />
        <path d="M{cx - 9} {cy - 4}q9-6 18 0M{cx - 10} {cy + 3}q10-6 20 0" />
      {/each}
    {:else if kind === 'dessert'}
      <path d="M30 66 74 40q14 6 17 21L30 66v16l61-5V61M30 74l61-5" />
      <circle cx="70" cy="44" r="6" class="paper" />
      <path d="M70 38q1-6 6-8" />
    {:else}
      <circle cx="60" cy="60" r="27" />
      <circle cx="60" cy="60" r="22" />
      <circle cx="60" cy="60" r="4" />
      <path d="M46 53q4-8 12-9" />
    {/if}
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: min(100%, 10rem);
    aspect-ratio: 1;
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .rim {
    stroke-dasharray: 1.5 5;
  }

  .filled .rim {
    fill: var(--paper);
    stroke-dasharray: none;
  }

  .paper {
    fill: var(--paper);
  }
</style>
