type Glyph = { line: string; tint?: string };

const drawings = {
	home: {
		line: 'M4 11.2L10.5 5.3Q12 4 13.5 5.3L20 11.2M6 10V17.5Q6 20 8.5 20H15.5Q18 20 18 17.5V10M12 16V20',
		tint: 'M12 4L20 11L18 12V20H6V12L4 11Z'
	},
	tasks: { line: 'M4 6.5L5.5 8L8.5 5M4 16.5L5.5 18L8.5 15M12.5 6.5H20M12.5 16.5H20' },
	gift: {
		line: 'M4 9.5H20V12.5H4ZM5.5 12.5H18.5V18Q18.5 20 16.5 20H7.5Q5.5 20 5.5 18ZM12 9.5V20M12 9C9 9 7 8 7.3 6C7.7 3.5 11 4.2 12 9C13 4.2 16.3 3.5 16.7 6C17 8 15 9 12 9',
		tint: 'M4 9.5H20V13H18.5V20H5.5V13H4Z'
	},
	history: { line: 'M5 20V13M12 20V5M19 20V9.5' },
	couple: {
		line: 'M8.5 11A3.5 3.5 0 1 0 8.5 4A3.5 3.5 0 0 0 8.5 11ZM2.5 19.5C2.5 16.5 5 14.5 8.5 14.5S14.5 16.5 14.5 19.5M15.5 4.2A3.5 3.5 0 0 1 15.5 10.8M18 14.8C20.3 15.5 21.5 17.2 21.5 19.5',
		tint: 'M8.5 11A3.5 3.5 0 1 0 8.5 4A3.5 3.5 0 0 0 8.5 11ZM2.5 19.5C2.5 16.5 5 14.5 8.5 14.5S14.5 16.5 14.5 19.5Z'
	},
	plus: { line: 'M12 5V19M5 12H19' },
	minus: { line: 'M5 12H19' },
	check: { line: 'M5 12.5L10 17.5L19.5 7' },
	close: { line: 'M6 6L18 18M18 6L6 18' },
	back: { line: 'M14.5 5.5L8 12L14.5 18.5' },
	next: { line: 'M9.5 5.5L16 12L9.5 18.5' },
	edit: {
		line: 'M5 19L6 15L15.5 5.5Q17 4 18.5 5.5T18.5 8.5L9 18Z',
		tint: 'M5 19L6 15L15.5 5.5Q17 4 18.5 5.5T18.5 8.5L9 18Z'
	},
	trash: {
		line: 'M4.5 7H19.5M9 7V5Q9 4 10 4H14Q15 4 15 5V7M6.5 7L7.3 18Q7.5 20 9.5 20H14.5Q16.5 20 16.7 18L17.5 7',
		tint: 'M6.5 7L7.3 18Q7.5 20 9.5 20H14.5Q16.5 20 16.7 18L17.5 7Z'
	},
	calendar: {
		line: 'M4.5 8Q4.5 5.5 7 5.5H17Q19.5 5.5 19.5 8V17.5Q19.5 20 17 20H7Q4.5 20 4.5 17.5ZM4.5 10.5H19.5M8.5 3.5V7M15.5 3.5V7',
		tint: 'M4.5 10.5V8Q4.5 5.5 7 5.5H17Q19.5 5.5 19.5 8V10.5Z'
	},
	pin: { line: 'M9 4H15L14.5 10L17.5 13.5H6.5L9.5 10ZM12 13.5V20', tint: 'M9 4H15L14.5 10L17.5 13.5H6.5L9.5 10Z' },
	sun: {
		line: 'M12 16A4 4 0 1 0 12 8A4 4 0 0 0 12 16ZM12 3V4M12 20V21M3 12H4M20 12H21M5.6 5.6L6.3 6.3M17.7 17.7L18.4 18.4M18.4 5.6L17.7 6.3M6.3 17.7L5.6 18.4',
		tint: 'M12 16A4 4 0 1 0 12 8A4 4 0 0 0 12 16Z'
	},
	more: { line: 'M5.5 12H5.51M12 12H12.01M18.5 12H18.51' },
	moon: {
		line: 'M19.5 14.5A8 8 0 1 1 9.5 4.5A6.5 6.5 0 0 0 19.5 14.5Z',
		tint: 'M19.5 14.5A8 8 0 1 1 9.5 4.5A6.5 6.5 0 0 0 19.5 14.5Z'
	}
} satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof drawings;

export const glyphs: Record<GlyphName, Glyph> = drawings;
export const glyphNames = Object.keys(drawings) as GlyphName[];
