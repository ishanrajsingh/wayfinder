import { describe, expect, test } from 'vitest';
import { buildGraphQLQueryBody } from '$lib/otp/graphql.js';

function modesFor(mode: string) {
	const { variables } = buildGraphQLQueryBody({
		fromPlace: '47.6062,-122.3321',
		toPlace: '47.6205,-122.3493',
		date: '12-12-2026',
		time: '9:00 AM',
		timeZone: 'America/Los_Angeles',
		mode
	}) as unknown as { variables: { modes: object } };
	return variables.modes;
}

describe('buildGraphQLQueryBody modes', () => {
	test.each([
		['WALK', ['WALK']],
		['BICYCLE', ['BICYCLE']]
	])('asks for a direct-only plan for %s', (mode, direct) => {
		expect(modesFor(mode)).toEqual({ direct, directOnly: true });
	});

	test('leaves every transit mode enabled for TRANSIT', () => {
		expect(modesFor('TRANSIT,WALK')).toEqual({ direct: ['WALK'] });
	});

	test.each(['BUS', 'TROLLEYBUS', 'COACH', 'MONORAIL', 'AIRPLANE', 'CABLE_CAR'])(
		'keeps transit on when %s is requested',
		(transitMode) => {
			expect(modesFor(`${transitMode},WALK`)).toEqual({
				direct: ['WALK'],
				transit: { transit: [{ mode: transitMode }] }
			});
		}
	);
});

describe('buildGraphQLQueryBody transfer cost', () => {
	function variablesFor(transferPenalty?: string) {
		const { variables } = buildGraphQLQueryBody({
			fromPlace: '47.6062,-122.3321',
			toPlace: '47.6205,-122.3493',
			date: '12-12-2026',
			time: '9:00 AM',
			timeZone: 'America/Los_Angeles',
			mode: 'TRANSIT,WALK',
			transferPenalty
		}) as unknown as { variables: { transferCost?: number } };
		return variables;
	}

	test('passes the transfer penalty to OTP as a cost per transfer', () => {
		expect(variablesFor('600').transferCost).toBe(600);
	});

	test.each(['0', '', 'abc', '-5', undefined])(
		'leaves the cost to the OTP server for a penalty of %s',
		(transferPenalty) => {
			expect(variablesFor(transferPenalty)).not.toHaveProperty('transferCost');
		}
	);
});
