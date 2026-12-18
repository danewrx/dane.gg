<script lang="ts">
	import { logger } from '$lib/logger';

	import { onMount } from 'svelte';
	import TypingHeader from '$lib/shared/components/TypingHeader.svelte';
	import { ChevronLeft, ChevronRight } from 'lucide-svelte';
	import emblaCarouselSvelte from 'embla-carousel-svelte';
	import { marked } from 'marked';
	import SkillIcon from '$lib/site/components/SkillIcon.svelte';
	import { resolveSkillIcon } from '$lib/site/skillIcons';

	interface Skill {
		id: string;
		name: string;
		iconType: string | null;
		iconName: string | null;
		iconText: string | null;
		svgUrl: string | null;
		svgInline: string | null;
		categoryId: string;
		displayOrder: number;
	}

	interface SkillCategory {
		id: string;
		name: string;
		displayOrder: number;
		skills: Skill[];
	}

	interface Certification {
		id: string;
		title: string;
		earned: string | null;
		endDate: string | null;
		isPresent: boolean;
		status: string;
		imageUrl: string | null;
		isExternal: boolean;
		displayOrder: number;
	}

	let skillCategories = $state<SkillCategory[]>([]);
	let isLoadingSkills = $state(true);
	let openSkillId = $state<string | null>(null);
	let certifications = $state<Certification[]>([]);
	let isLoadingCerts = $state(true);
	let biographyContent = $state('');
	let isLoadingBiography = $state(true);

	onMount(() => {
		updateCertsPerPage();

		if (typeof window !== 'undefined') {
			window.addEventListener('resize', updateCertsPerPage);
		}

		void Promise.all([loadSkills(), loadCertifications(), loadBiography()]);

		return () => {
			if (typeof window !== 'undefined') {
				window.removeEventListener('resize', updateCertsPerPage);
			}
		};
	});

	// Listen to select events when API is available
	$effect(() => {
		if (emblaApi) {
			emblaApi.on('select', onSelect);
			onSelect(); // Initial state

			return () => {
				if (emblaApi) {
					emblaApi.off('select', onSelect);
				}
			};
		}
	});

	let overlayIds = $state<Record<string, false | 'left' | 'right'>>({});

	function placeSkill(event: Event, id: string) {
		const chip = event.currentTarget as HTMLElement;
		const item = chip.closest('li');
		const list = item?.parentElement;
		if (!item || !list) return;
		const top = item.getBoundingClientRect().top;
		const rowEnd = Math.max(
			...[...list.children]
				.map((el) => el.getBoundingClientRect())
				.filter((r) => Math.abs(r.top - top) < 2)
				.map((r) => r.right)
		);
		// where the chip's right edge ends up once the label is fully shown
		const box = chip.getBoundingClientRect();
		const label = chip.querySelector('.skill-name')?.getBoundingClientRect();
		const style = getComputedStyle(chip);
		const grownRight =
			(label?.right ?? box.right) +
			parseFloat(style.paddingRight) +
			parseFloat(style.borderRightWidth);
		const extra = Math.max(0, grownRight - box.right) + 1;
		const limit =
			list.getBoundingClientRect().right - parseFloat(getComputedStyle(list).paddingRight);
		// on phones always use the label
		if (!window.matchMedia('(max-width: 768px)').matches && rowEnd + extra <= limit) {
			overlayIds[id] = false;
			return;
		}
		// open towards the side that has room
		overlayIds[id] = grownRight + 1 <= limit ? 'right' : 'left';
	}

	function toggleSkill(id: string) {
		openSkillId = openSkillId === id ? null : id;
	}

	async function loadSkills() {
		try {
			const response = await fetch('/api/skills');
			if (response.ok) {
				const result = await response.json();
				skillCategories = result.data || [];
			}
		} catch (error) {
			logger.error('Error loading skills:', error);
		} finally {
			isLoadingSkills = false;
		}
	}

	async function loadCertifications() {
		try {
			const response = await fetch('/api/certifications');
			if (response.ok) {
				const result = await response.json();
				certifications = result.data || [];
			}
		} catch (error) {
			logger.error('Error loading certifications:', error);
		} finally {
			isLoadingCerts = false;
		}
	}

	async function loadBiography() {
		try {
			isLoadingBiography = true;
			const response = await fetch('/api/config/about_biography');

			if (response.ok) {
				const result = await response.json();
				if (result.data?.value) {
					biographyContent = await marked.parse(result.data.value);
				} else {
					biographyContent = '';
				}
			}
		} catch (error) {
			logger.error('Error loading biography:', error);
			biographyContent = '';
		} finally {
			isLoadingBiography = false;
		}
	}

	function getImageUrl(path: string | null, isExternal: boolean): string {
		if (!path) return '';
		// If it's an external URL, just return it
		if (isExternal || path.startsWith('http://') || path.startsWith('https://')) {
			return path;
		}
		// If starts with /uploads/, serve through the API
		if (path.startsWith('/uploads/')) {
			const filename = path.replace('/uploads/', '');
			return `/api/upload/file/${filename}`;
		}
		return path;
	}

	// Embla Carousel setup
	let emblaApi: any;
	let canScrollPrev = $state(false);
	let canScrollNext = $state(false);

	// Update certsPerPage based on screen size
	let certsPerPage = $state(2);

	function updateCertsPerPage() {
		if (typeof window !== 'undefined') {
			certsPerPage = window.innerWidth <= 768 ? 1 : 2;
		}
	}

	// Embla options - loop requires enough slides to work properly
	let options = $derived.by(() => ({
		loop: certifications.length > certsPerPage,
		slidesToScroll: 1,
		align: 'start' as const,
		dragFree: false,
		containScroll: (certifications.length > certsPerPage ? false : 'trimSnaps') as
			| false
			| 'trimSnaps'
	}));

	function onInit(event: CustomEvent) {
		emblaApi = event.detail;
		if (emblaApi) {
			emblaApi.on('select', onSelect);
			emblaApi.on('reInit', onSelect);
			onSelect();
		}
	}

	function onSelect() {
		if (!emblaApi) {
			canScrollPrev = false;
			canScrollNext = false;
			return;
		}
		// When loop is enabled, buttons should always be enabled
		const isLooping = certifications.length > certsPerPage;
		if (isLooping) {
			canScrollPrev = true;
			canScrollNext = true;
		} else {
			canScrollPrev = emblaApi.canScrollPrev();
			canScrollNext = emblaApi.canScrollNext();
		}
	}

	function scrollPrev() {
		emblaApi?.scrollPrev();
	}

	function scrollNext() {
		emblaApi?.scrollNext();
	}
</script>

<TypingHeader text="About" />

<div class="page-content">
	<!-- About Me Section -->
	<section class="about-section">
		<h2 class="section-title">About Me</h2>
		<div class="bio-content">
			{#if isLoadingBiography}
				<p>Loading...</p>
			{:else if biographyContent}
				{@html biographyContent}
			{:else}
				<p class="bio-empty">No data is available.</p>
			{/if}
		</div>
	</section>

	<!-- Skills Section -->
	<section class="skills-section">
		<h2 class="section-title">Skills</h2>
		{#if isLoadingSkills}
			<div class="skills-loading">
				<p>Loading skills...</p>
			</div>
		{:else if skillCategories.length > 0}
			<div class="skills-grid">
				{#each skillCategories as category (category.id)}
					{#if category.skills.length > 0}
						<div class="skill-card">
							<h3 class="skill-category">{category.name}</h3>
							<ul class="skill-list">
								{#each category.skills as skill (skill.id)}
									{@const icon = resolveSkillIcon(skill)}
									<li
										class="skill-item"
										class:has-icon={icon}
										class:overlay={overlayIds[skill.id]}
										class:expand-right={overlayIds[skill.id] === 'right'}
										title={skill.name}
									>
										{#if icon}
											<button
												type="button"
												class="skill-chip"
												class:open={openSkillId === skill.id}
												aria-expanded={openSkillId === skill.id}
												onclick={() => toggleSkill(skill.id)}
												onpointerenter={(e) => placeSkill(e, skill.id)}
												onfocus={(e) => placeSkill(e, skill.id)}
												onblur={() => (openSkillId = null)}
												ontransitionend={(e) => {
													const chip = e.currentTarget;
													if (!chip.matches(':hover, :focus-visible, .open'))
														overlayIds[skill.id] = false;
												}}
											>
												<SkillIcon {icon} />
												<span class="skill-name">{skill.name}</span>
											</button>
										{:else}
											<span class="skill-chip"><span class="skill-name">{skill.name}</span></span>
										{/if}
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				{/each}
			</div>
		{:else}
			<p class="no-skills">No skills to display.</p>
		{/if}
	</section>

	<!-- Certifications Section -->
	<section class="certifications-section">
		<h2 class="section-title">Certifications</h2>
		<p class="section-subtitle">
			Here are some of the active certifications which I hold across various different technologies:
		</p>

		{#if isLoadingCerts}
			<div class="certifications-loading">
				<p>Loading certifications...</p>
			</div>
		{:else if certifications.length > 0}
			<div class="certifications-carousel">
				<button class="carousel-nav prev" onclick={scrollPrev} disabled={!canScrollPrev}>
					<ChevronLeft size={24} />
				</button>

				<div class="embla" use:emblaCarouselSvelte={{ options, plugins: [] }} onemblaInit={onInit}>
					<div class="embla__container">
						{#each certifications as cert}
							<div class="embla__slide">
								<div class="certification-card">
									{#if cert.imageUrl}
										<div class="cert-badge">
											<img
												src={getImageUrl(cert.imageUrl, cert.isExternal)}
												alt={cert.title}
												onerror={(e) =>
													((e.currentTarget as HTMLImageElement).style.display = 'none')}
											/>
										</div>
									{/if}
									<h4 class="cert-name">{cert.title}</h4>
									<p class="cert-meta">
										{#if cert.earned}
											{#if cert.isPresent}
												{cert.earned} - Present
											{:else if cert.endDate}
												{cert.earned} - {cert.endDate}
											{:else}
												Earned {cert.earned}
											{/if}
											{#if cert.status && cert.status !== 'Active'}
												· {cert.status}
											{/if}
										{:else if cert.status}
											{cert.status}
										{/if}
									</p>
								</div>
							</div>
						{/each}
					</div>
				</div>

				<button class="carousel-nav next" onclick={scrollNext} disabled={!canScrollNext}>
					<ChevronRight size={24} />
				</button>
			</div>
		{:else}
			<p class="no-certifications">No certifications to display.</p>
		{/if}
	</section>
</div>

<style>
	.page-content {
		width: 100%;
		padding: 0 0.5rem 2rem 0.5rem;
	}

	.section-title {
		font-size: calc(1.5 * 16 * 1em / 14);
		font-weight: 600;
		color: var(--text-primary, #ffffff);
		margin-bottom: 1rem;
	}

	.section-subtitle {
		color: var(--text-secondary, #a1a1aa);
		font-size: calc(14 * 1em / 14);
		margin-bottom: 1.5rem;
	}

	/* About Me Section */
	.about-section {
		margin-bottom: 3rem;
	}

	.bio-content {
		color: var(--text-primary, #ffffff);
		font-size: calc(14 * 1em / 14);
		line-height: 1.7;
	}

	.bio-content :global(a) {
		color: var(--accent-color, #6366f1);
		text-decoration: underline;
	}

	.bio-content :global(a:hover) {
		color: var(--accent-color-light, #818cf8);
	}

	.bio-content :global(p) {
		margin-bottom: 1rem;
	}

	.bio-content :global(p:last-child) {
		margin-bottom: 0;
	}

	.bio-empty {
		color: var(--text-secondary, #a1a1aa);
		text-align: center;
		padding: 2rem 0;
		margin: 0;
	}

	/* Skills Section */
	.skills-section {
		margin-bottom: 3rem;
		padding-top: 2rem;
		border-top: 1px solid var(--border-color, #3a3a3a);
	}

	/* Label column is as wide as the widest heading */
	.skills-grid {
		display: grid;
		grid-template-columns: fit-content(40%) 1fr;
		row-gap: 1rem;
	}

	.skill-card {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: 10rem 1fr; /* fallback */
		grid-template-columns: subgrid;
		background: transparent;
		border: 1px solid var(--border-color, #ffffff);
		border-radius: 0;
		box-sizing: border-box;
	}

	/* Label cell */
	.skill-category {
		display: flex;
		min-width: 10rem;
		align-items: center;
		margin: 0;
		padding: 1rem 1rem 1rem 1.25rem;
		border-left: 3px solid var(--accent-color, var(--border-color, #3a3a3a));
		border-right: 1px solid var(--border-color, #3a3a3a);
		background: color-mix(in srgb, var(--accent-color, transparent) 8%, transparent);
		/* theme fonts differ a lot in size: scale with the theme but never drop below 1.25rem */
		font-size: max(calc(1.0625 * 16 * 1em / 14), 1.25rem);
		font-weight: 600;
		letter-spacing: 0.04em;
		line-height: 1;
		text-box: trim-both cap alphabetic;
		color: var(--text-primary, #ffffff);
		overflow-wrap: break-word;
	}

	.skill-list {
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		gap: 0.5rem;
		list-style: none;
		margin: 0;
		padding: 1rem 1.25rem;
	}

	.skill-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		height: 2.75rem;
		padding: 0 0.4rem;
		box-sizing: border-box;
		border: 1px solid var(--border-color, #3a3a3a);
		color: var(--text-primary, #ffffff);
		white-space: nowrap;
		font: inherit;
		background: transparent;
	}

	button.skill-chip {
		cursor: pointer;
	}

	/* Text-only chips */
	.skill-item:not(.has-icon) .skill-chip {
		justify-content: center;
		min-width: 2.75rem;
		padding: 0 0.75rem;
	}

	.has-icon .skill-chip {
		justify-content: flex-start;
		max-width: 2.75rem;
		overflow: hidden;
		transition: max-width 0.25s ease;
	}

	.has-icon:hover .skill-chip,
	.has-icon .skill-chip.open,
	.has-icon .skill-chip:focus-visible {
		max-width: 16rem;
		border-color: var(--accent-color, var(--border-color, #3a3a3a));
		background: var(--bg-secondary, transparent);
	}

	.has-icon:hover .skill-name,
	.has-icon .skill-chip.open .skill-name,
	.has-icon .skill-chip:focus-visible .skill-name {
		color: var(--text-primary, #ffffff);
	}

	.skill-item {
		position: relative; /* anchors label to its own slot */
	}

	.has-icon.overlay:hover .skill-chip,
	.has-icon.overlay .skill-chip.open,
	.has-icon.overlay .skill-chip:focus-visible {
		max-width: 2.75rem;
	}

	.overlay .skill-chip {
		overflow: visible;
		justify-content: center;
		width: 2.75rem;
	}

	.overlay .skill-name {
		position: absolute;
		right: 0;
		bottom: calc(100% + 0.375rem);
		z-index: 2;
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--accent-color, var(--border-color, #3a3a3a));
		background: var(--bg-secondary, var(--bg-primary, #141414));
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.15s ease;
	}

	.overlay.expand-right .skill-name {
		right: auto;
		left: 0;
	}

	.overlay:hover .skill-name,
	.overlay .skill-chip.open .skill-name,
	.overlay .skill-chip:focus-visible .skill-name {
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.has-icon .skill-chip {
			transition: none;
		}
	}

	/* Tie into the active theme */
	.skill-chip :global(.skill-icon) {
		color: var(--accent-color, var(--text-primary, #ffffff));
		width: 1.75rem;
		height: 1.75rem;
		flex-shrink: 0;
	}

	.skill-name {
		font-size: max(calc(13 * 1em / 14), 0.9rem);
		color: var(--text-secondary, #a1a1aa);
		padding-right: 0.25rem;
		/* centre the visible letters */
		text-box: trim-both cap alphabetic;
	}

	.skills-loading,
	.no-skills {
		text-align: center;
		color: var(--text-secondary, #a1a1aa);
		padding: 2rem;
	}

	.certifications-loading,
	.no-certifications {
		text-align: center;
		color: var(--text-secondary, #a1a1aa);
		padding: 2rem;
	}

	/* Certifications Section */
	.certifications-section {
		padding-top: 2rem;
		border-top: 1px solid var(--border-color, #3a3a3a);
	}

	.certifications-carousel {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		background: transparent;
		border: 1px solid var(--border-color, #ffffff);
		padding: 2rem 1.5rem;
	}

	.carousel-nav {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		background: var(--bg-primary, #141414);
		border: 1px solid var(--border-color, #ffffff);
		border-radius: 0;
		color: var(--text-primary, #ffffff);
		cursor: pointer;
		transition: all 0.2s ease;
		flex-shrink: 0;
	}

	.carousel-nav:hover:not(:disabled) {
		background: var(--text-primary, #ffffff);
		color: var(--bg-primary, #141414);
		transform: scale(1.05);
	}

	.carousel-nav:active:not(:disabled) {
		transform: scale(0.95);
	}

	.carousel-nav:disabled {
		opacity: 0.3;
		cursor: not-allowed;
		border-color: var(--text-muted, #666);
	}

	.embla {
		flex: 1;
		overflow: hidden;
		position: relative;
	}

	.embla__container {
		display: flex;
	}

	.embla__slide {
		flex: 0 0 50%;
		min-width: 0;
		box-sizing: border-box;
		position: relative;
		padding: 0 1rem;
	}

	.certification-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 0.75rem;
		max-width: 250px;
		margin: 0 auto;
		width: 100%;
	}

	.cert-badge {
		width: 80px;
		height: 80px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cert-badge img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
	}

	.cert-name {
		font-size: calc(14 * 1em / 14);
		font-weight: 600;
		color: var(--text-primary, #ffffff);
		max-width: 200px;
	}

	.cert-meta {
		font-size: calc(12 * 1em / 14);
		color: var(--text-secondary, #a1a1aa);
	}

	/* Responsive */
	@media (max-width: 768px) {
		.skills-grid,
		.skill-card {
			grid-template-columns: 1fr;
		}

		.skill-category {
			border-right: 0;
			border-bottom: 1px solid var(--border-color, #3a3a3a);
		}

		.embla__slide {
			flex: 0 0 100%;
			padding: 0;
		}

		.certifications-carousel {
			flex-direction: row;
			gap: 1rem;
			padding: 1rem 0;
		}

		.carousel-nav {
			width: 40px;
			height: 40px;
		}

		.certification-card {
			max-width: 100%;
		}
	}
</style>
