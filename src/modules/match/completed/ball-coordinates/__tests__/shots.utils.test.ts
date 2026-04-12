import { baseTheme } from '@/core/theme/theme';

import { bc } from '../i18n/register';
import type { BallCoordinateShot } from '../types';
import {
  getShotColor,
  mapShotDetails,
  translateShotBodyPart,
  translateShotOutcome,
} from '../utils/shots';

describe('shots utils', () => {
  it('ritorna colore per goal', () => {
    const c = getShotColor('goal', baseTheme);
    expect(typeof c).toBe('string');
  });
  it('traduce outcome goal', () => {
    const label = translateShotOutcome('goal');
    expect(label.length).toBeGreaterThan(0);
  });
  it('ha traduzioni complete per outcome/situazioni/bodypart', () => {
    const keys = ['outcome.goal', 'situation.corner', 'bodyPart.head', 'unknown'];
    keys.forEach((key) => {
      expect(bc(key)).not.toBe(key);
    });
  });
  it('normalizza valori con underscore/case e fornisce fallback body part', () => {
    expect(getShotColor('GOAL', baseTheme)).toBe(getShotColor('goal', baseTheme));
    expect(translateShotBodyPart(null)).toBeDefined();
  });
  it('mapShotDetails arricchisce i dati o ritorna null', () => {
    expect(mapShotDetails(null, baseTheme)).toBeNull();
    const shot: BallCoordinateShot = {
      id: '1',
      fixture_id: '1',
      team_id: '10',
      shottype: 'MISS',
      player_id: 'p',
      playercoordinates_x: 10,
      playercoordinates_y: 20,
      goalmouthcoordinates_x: null,
      goalmouthcoordinates_y: null,
      goalmouthcoordinates_z: null,
      situation: 'FAST_BREAK',
      bodypart: 'LEFT_FOOT',
      time: 33,
    };
    const enriched = mapShotDetails(shot, baseTheme);
    expect(enriched?.labels.outcome).toBeDefined();
    expect(enriched?.icon).toBeDefined();
  });
});
