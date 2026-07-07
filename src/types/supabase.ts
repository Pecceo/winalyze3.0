export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '12.2.3 (519615d)';
  };
  public: {
    Tables: {
      ballcoordinates: {
        Row: {
          bodypart: string | null;
          fixture_id: number | null;
          goalmouthcoordinates_x: number | null;
          goalmouthcoordinates_y: number | null;
          goalmouthcoordinates_z: number | null;
          id: number;
          last_updated: string;
          player_id: number | null;
          playercoordinates_x: number | null;
          playercoordinates_y: number | null;
          shottype: string | null;
          situation: string | null;
          team_id: number | null;
          time: number | null;
        };
        Insert: {
          bodypart?: string | null;
          fixture_id?: number | null;
          goalmouthcoordinates_x?: number | null;
          goalmouthcoordinates_y?: number | null;
          goalmouthcoordinates_z?: number | null;
          id?: number;
          last_updated?: string;
          player_id?: number | null;
          playercoordinates_x?: number | null;
          playercoordinates_y?: number | null;
          shottype?: string | null;
          situation?: string | null;
          team_id?: number | null;
          time?: number | null;
        };
        Update: {
          bodypart?: string | null;
          fixture_id?: number | null;
          goalmouthcoordinates_x?: number | null;
          goalmouthcoordinates_y?: number | null;
          goalmouthcoordinates_z?: number | null;
          id?: number;
          last_updated?: string;
          player_id?: number | null;
          playercoordinates_x?: number | null;
          playercoordinates_y?: number | null;
          shottype?: string | null;
          situation?: string | null;
          team_id?: number | null;
          time?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'ballcoordinates_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ballcoordinates_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ballcoordinates_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      bookmakers: {
        Row: {
          id: number;
          last_updated: string;
          legacy_id: number | null;
          name: string | null;
        };
        Insert: {
          id: number;
          last_updated?: string;
          legacy_id?: number | null;
          name?: string | null;
        };
        Update: {
          id?: number;
          last_updated?: string;
          legacy_id?: number | null;
          name?: string | null;
        };
        Relationships: [];
      };
      coaches: {
        Row: {
          common_name: string | null;
          country_id: number | null;
          date_of_birth: string | null;
          display_name: string | null;
          end: string | null;
          firstname: string | null;
          gender: string | null;
          height: number | null;
          id: number;
          image_path: string | null;
          last_updated: string | null;
          lastname: string | null;
          name: string | null;
          nationality_id: number | null;
          player_id: number | null;
          raw: Json | null;
          sport_id: number;
          start: string | null;
          team_id: number | null;
          weight: number | null;
        };
        Insert: {
          common_name?: string | null;
          country_id?: number | null;
          date_of_birth?: string | null;
          display_name?: string | null;
          end?: string | null;
          firstname?: string | null;
          gender?: string | null;
          height?: number | null;
          id: number;
          image_path?: string | null;
          last_updated?: string | null;
          lastname?: string | null;
          name?: string | null;
          nationality_id?: number | null;
          player_id?: number | null;
          raw?: Json | null;
          sport_id?: number;
          start?: string | null;
          team_id?: number | null;
          weight?: number | null;
        };
        Update: {
          common_name?: string | null;
          country_id?: number | null;
          date_of_birth?: string | null;
          display_name?: string | null;
          end?: string | null;
          firstname?: string | null;
          gender?: string | null;
          height?: number | null;
          id?: number;
          image_path?: string | null;
          last_updated?: string | null;
          lastname?: string | null;
          name?: string | null;
          nationality_id?: number | null;
          player_id?: number | null;
          raw?: Json | null;
          sport_id?: number;
          start?: string | null;
          team_id?: number | null;
          weight?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coaches_country_id_fkey';
            columns: ['country_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coaches_nationality_id_fkey';
            columns: ['nationality_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coaches_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      countries: {
        Row: {
          code: string | null;
          continent: string | null;
          continent_id: number | null;
          flag_image: string | null;
          id: number;
          last_updated: string | null;
          name: string;
        };
        Insert: {
          code?: string | null;
          continent?: string | null;
          continent_id?: number | null;
          flag_image?: string | null;
          id: number;
          last_updated?: string | null;
          name: string;
        };
        Update: {
          code?: string | null;
          continent?: string | null;
          continent_id?: number | null;
          flag_image?: string | null;
          id?: number;
          last_updated?: string | null;
          name?: string;
        };
        Relationships: [];
      };
      dispersion_factors: {
        Row: {
          created_at: string | null;
          id: number;
          league_id: number;
          n_matches: number | null;
          phi: number;
          season_bucket: string | null;
          stat: string;
        };
        Insert: {
          created_at?: string | null;
          id?: number;
          league_id: number;
          n_matches?: number | null;
          phi: number;
          season_bucket?: string | null;
          stat: string;
        };
        Update: {
          created_at?: string | null;
          id?: number;
          league_id?: number;
          n_matches?: number | null;
          phi?: number;
          season_bucket?: string | null;
          stat?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          created_at: string | null;
          fixture_id: number;
          id: number;
          info: string | null;
          last_updated: string | null;
          minute: number | null;
          participant_id: number | null;
          player_id: number | null;
          related_player_id: number | null;
          type: number;
        };
        Insert: {
          created_at?: string | null;
          fixture_id: number;
          id: number;
          info?: string | null;
          last_updated?: string | null;
          minute?: number | null;
          participant_id?: number | null;
          player_id?: number | null;
          related_player_id?: number | null;
          type: number;
        };
        Update: {
          created_at?: string | null;
          fixture_id?: number;
          id?: number;
          info?: string | null;
          last_updated?: string | null;
          minute?: number | null;
          participant_id?: number | null;
          player_id?: number | null;
          related_player_id?: number | null;
          type?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'events_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_participant_id_fkey';
            columns: ['participant_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_related_player_id_fkey';
            columns: ['related_player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_type_fkey';
            columns: ['type'];
            isOneToOne: false;
            referencedRelation: 'type';
            referencedColumns: ['id'];
          },
        ];
      };
      fixtures: {
        Row: {
          away_team_id: number | null;
          date: string | null;
          home_team_id: number | null;
          ht_away: number | null;
          ht_home: number | null;
          id: number;
          last_updated: string | null;
          league_id: number | null;
          lineups_away: string | null;
          lineups_home: string | null;
          referee_id: number | null;
          round: string | null;
          score_away: number | null;
          score_home: number | null;
          season_id: number | null;
          sofascore_url: string | null;
          status: string | null;
        };
        Insert: {
          away_team_id?: number | null;
          date?: string | null;
          home_team_id?: number | null;
          ht_away?: number | null;
          ht_home?: number | null;
          id: number;
          last_updated?: string | null;
          league_id?: number | null;
          lineups_away?: string | null;
          lineups_home?: string | null;
          referee_id?: number | null;
          round?: string | null;
          score_away?: number | null;
          score_home?: number | null;
          season_id?: number | null;
          sofascore_url?: string | null;
          status?: string | null;
        };
        Update: {
          away_team_id?: number | null;
          date?: string | null;
          home_team_id?: number | null;
          ht_away?: number | null;
          ht_home?: number | null;
          id?: number;
          last_updated?: string | null;
          league_id?: number | null;
          lineups_away?: string | null;
          lineups_home?: string | null;
          referee_id?: number | null;
          round?: string | null;
          score_away?: number | null;
          score_home?: number | null;
          season_id?: number | null;
          sofascore_url?: string | null;
          status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fixtures_away_team_id_fkey';
            columns: ['away_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fixtures_home_team_id_fkey';
            columns: ['home_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fixtures_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fixtures_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_fixtures_referee';
            columns: ['referee_id'];
            isOneToOne: false;
            referencedRelation: 'referees';
            referencedColumns: ['id'];
          },
        ];
      };
      league_colors: {
        Row: {
          background_color: string | null;
          id: number;
          text_color: string | null;
        };
        Insert: {
          background_color?: string | null;
          id?: number;
          text_color?: string | null;
        };
        Update: {
          background_color?: string | null;
          id?: number;
          text_color?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'league_colors_id_fkey';
            columns: ['id'];
            isOneToOne: true;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
        ];
      };
      league_teams: {
        Row: {
          created_at: string | null;
          id: number;
          league_id: number;
          season_id: number;
          team_id: number;
        };
        Insert: {
          created_at?: string | null;
          id?: number;
          league_id: number;
          season_id: number;
          team_id: number;
        };
        Update: {
          created_at?: string | null;
          id?: number;
          league_id?: number;
          season_id?: number;
          team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'league_teams_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'league_teams_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      leagues: {
        Row: {
          country: number | null;
          current_season_id: number | null;
          current_season_name: string | null;
          data: Json | null;
          ending_at: string | null;
          id: number;
          last_updated: string | null;
          logo: string | null;
          name: string;
          season: number | null;
          starting_at: string | null;
          sub_type: string | null;
          type: string | null;
        };
        Insert: {
          country?: number | null;
          current_season_id?: number | null;
          current_season_name?: string | null;
          data?: Json | null;
          ending_at?: string | null;
          id: number;
          last_updated?: string | null;
          logo?: string | null;
          name: string;
          season?: number | null;
          starting_at?: string | null;
          sub_type?: string | null;
          type?: string | null;
        };
        Update: {
          country?: number | null;
          current_season_id?: number | null;
          current_season_name?: string | null;
          data?: Json | null;
          ending_at?: string | null;
          id?: number;
          last_updated?: string | null;
          logo?: string | null;
          name?: string;
          season?: number | null;
          starting_at?: string | null;
          sub_type?: string | null;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_leagues_country';
            columns: ['country'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
        ];
      };
      lineups: {
        Row: {
          fixture_id: number;
          formation_field: string | null;
          last_updated: string | null;
          player_id: number;
          team_id: number;
          type_id: number;
        };
        Insert: {
          fixture_id: number;
          formation_field?: string | null;
          last_updated?: string | null;
          player_id: number;
          team_id: number;
          type_id: number;
        };
        Update: {
          fixture_id?: number;
          formation_field?: string | null;
          last_updated?: string | null;
          player_id?: number;
          team_id?: number;
          type_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'lineups_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lineups_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lineups_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lineups_type_id_fkey';
            columns: ['type_id'];
            isOneToOne: false;
            referencedRelation: 'type';
            referencedColumns: ['id'];
          },
        ];
      };
      markets: {
        Row: {
          developer_name: string;
          has_winning_calculations: boolean;
          id: number;
          last_updated: string;
          legacy_id: number | null;
          name: string;
        };
        Insert: {
          developer_name: string;
          has_winning_calculations?: boolean;
          id: number;
          last_updated?: string;
          legacy_id?: number | null;
          name: string;
        };
        Update: {
          developer_name?: string;
          has_winning_calculations?: boolean;
          id?: number;
          last_updated?: string;
          legacy_id?: number | null;
          name?: string;
        };
        Relationships: [];
      };
      match_statistics: {
        Row: {
          accurate_crosses_away: number | null;
          accurate_crosses_home: number | null;
          accurate_passes_away: number | null;
          accurate_passes_home: number | null;
          accurate_passes_percentage_away: number | null;
          accurate_passes_percentage_home: number | null;
          attacks_away: number | null;
          attacks_home: number | null;
          ball_safe_away: number | null;
          ball_safe_home: number | null;
          big_chances_away: number | null;
          big_chances_home: number | null;
          big_chances_missed_away: number | null;
          big_chances_missed_home: number | null;
          corners_away: number | null;
          corners_home: number | null;
          dangerous_attacks_away: number | null;
          dangerous_attacks_home: number | null;
          expected_goals_away: number | null;
          expected_goals_home: number | null;
          expected_goals_on_target_away: number | null;
          expected_goals_on_target_home: number | null;
          expected_goals_prevented_away: number | null;
          expected_goals_prevented_home: number | null;
          extra_stats: Json | null;
          fixture_id: number;
          fouls_away: number | null;
          fouls_home: number | null;
          interceptions_away: number | null;
          interceptions_home: number | null;
          last_updated: string | null;
          offsides_away: number | null;
          offsides_home: number | null;
          passes_away: number | null;
          passes_home: number | null;
          possession_away: number | null;
          possession_home: number | null;
          red_cards_away: number | null;
          red_cards_home: number | null;
          saves_away: number | null;
          saves_home: number | null;
          shooting_performance_away: number | null;
          shooting_performance_home: number | null;
          shots_away: number | null;
          shots_blocked_away: number | null;
          shots_blocked_home: number | null;
          shots_home: number | null;
          shots_inside_away: number | null;
          shots_inside_home: number | null;
          shots_off_away: number | null;
          shots_off_home: number | null;
          shots_on_target_away: number | null;
          shots_on_target_home: number | null;
          shots_outside_away: number | null;
          shots_outside_home: number | null;
          tackles_away: number | null;
          tackles_home: number | null;
          throwins_away: number | null;
          throwins_home: number | null;
          total_crosses_away: number | null;
          total_crosses_home: number | null;
          yellow_cards_away: number | null;
          yellow_cards_home: number | null;
        };
        Insert: {
          accurate_crosses_away?: number | null;
          accurate_crosses_home?: number | null;
          accurate_passes_away?: number | null;
          accurate_passes_home?: number | null;
          accurate_passes_percentage_away?: number | null;
          accurate_passes_percentage_home?: number | null;
          attacks_away?: number | null;
          attacks_home?: number | null;
          ball_safe_away?: number | null;
          ball_safe_home?: number | null;
          big_chances_away?: number | null;
          big_chances_home?: number | null;
          big_chances_missed_away?: number | null;
          big_chances_missed_home?: number | null;
          corners_away?: number | null;
          corners_home?: number | null;
          dangerous_attacks_away?: number | null;
          dangerous_attacks_home?: number | null;
          expected_goals_away?: number | null;
          expected_goals_home?: number | null;
          expected_goals_on_target_away?: number | null;
          expected_goals_on_target_home?: number | null;
          expected_goals_prevented_away?: number | null;
          expected_goals_prevented_home?: number | null;
          extra_stats?: Json | null;
          fixture_id: number;
          fouls_away?: number | null;
          fouls_home?: number | null;
          interceptions_away?: number | null;
          interceptions_home?: number | null;
          last_updated?: string | null;
          offsides_away?: number | null;
          offsides_home?: number | null;
          passes_away?: number | null;
          passes_home?: number | null;
          possession_away?: number | null;
          possession_home?: number | null;
          red_cards_away?: number | null;
          red_cards_home?: number | null;
          saves_away?: number | null;
          saves_home?: number | null;
          shooting_performance_away?: number | null;
          shooting_performance_home?: number | null;
          shots_away?: number | null;
          shots_blocked_away?: number | null;
          shots_blocked_home?: number | null;
          shots_home?: number | null;
          shots_inside_away?: number | null;
          shots_inside_home?: number | null;
          shots_off_away?: number | null;
          shots_off_home?: number | null;
          shots_on_target_away?: number | null;
          shots_on_target_home?: number | null;
          shots_outside_away?: number | null;
          shots_outside_home?: number | null;
          tackles_away?: number | null;
          tackles_home?: number | null;
          throwins_away?: number | null;
          throwins_home?: number | null;
          total_crosses_away?: number | null;
          total_crosses_home?: number | null;
          yellow_cards_away?: number | null;
          yellow_cards_home?: number | null;
        };
        Update: {
          accurate_crosses_away?: number | null;
          accurate_crosses_home?: number | null;
          accurate_passes_away?: number | null;
          accurate_passes_home?: number | null;
          accurate_passes_percentage_away?: number | null;
          accurate_passes_percentage_home?: number | null;
          attacks_away?: number | null;
          attacks_home?: number | null;
          ball_safe_away?: number | null;
          ball_safe_home?: number | null;
          big_chances_away?: number | null;
          big_chances_home?: number | null;
          big_chances_missed_away?: number | null;
          big_chances_missed_home?: number | null;
          corners_away?: number | null;
          corners_home?: number | null;
          dangerous_attacks_away?: number | null;
          dangerous_attacks_home?: number | null;
          expected_goals_away?: number | null;
          expected_goals_home?: number | null;
          expected_goals_on_target_away?: number | null;
          expected_goals_on_target_home?: number | null;
          expected_goals_prevented_away?: number | null;
          expected_goals_prevented_home?: number | null;
          extra_stats?: Json | null;
          fixture_id?: number;
          fouls_away?: number | null;
          fouls_home?: number | null;
          interceptions_away?: number | null;
          interceptions_home?: number | null;
          last_updated?: string | null;
          offsides_away?: number | null;
          offsides_home?: number | null;
          passes_away?: number | null;
          passes_home?: number | null;
          possession_away?: number | null;
          possession_home?: number | null;
          red_cards_away?: number | null;
          red_cards_home?: number | null;
          saves_away?: number | null;
          saves_home?: number | null;
          shooting_performance_away?: number | null;
          shooting_performance_home?: number | null;
          shots_away?: number | null;
          shots_blocked_away?: number | null;
          shots_blocked_home?: number | null;
          shots_home?: number | null;
          shots_inside_away?: number | null;
          shots_inside_home?: number | null;
          shots_off_away?: number | null;
          shots_off_home?: number | null;
          shots_on_target_away?: number | null;
          shots_on_target_home?: number | null;
          shots_outside_away?: number | null;
          shots_outside_home?: number | null;
          tackles_away?: number | null;
          tackles_home?: number | null;
          throwins_away?: number | null;
          throwins_home?: number | null;
          total_crosses_away?: number | null;
          total_crosses_home?: number | null;
          yellow_cards_away?: number | null;
          yellow_cards_home?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'match_statistics_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: true;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
        ];
      };
      model_params: {
        Row: {
          calibrated: boolean | null;
          created_at: string | null;
          id: number;
          league_id: number | null;
          model_name: string;
          params: Json;
          season_bucket: string | null;
          stat: string;
        };
        Insert: {
          calibrated?: boolean | null;
          created_at?: string | null;
          id?: number;
          league_id?: number | null;
          model_name: string;
          params: Json;
          season_bucket?: string | null;
          stat: string;
        };
        Update: {
          calibrated?: boolean | null;
          created_at?: string | null;
          id?: number;
          league_id?: number | null;
          model_name?: string;
          params?: Json;
          season_bucket?: string | null;
          stat?: string;
        };
        Relationships: [];
      };
      odds_snapshots: {
        Row: {
          book: string | null;
          captured_at: string;
          direction: string;
          entity_id: number;
          fixture_id: number;
          id: number;
          line: number;
          market_key: string;
          odds_decimal: number;
          raw: Json | null;
          scope: string;
        };
        Insert: {
          book?: string | null;
          captured_at?: string;
          direction: string;
          entity_id: number;
          fixture_id: number;
          id?: number;
          line: number;
          market_key: string;
          odds_decimal: number;
          raw?: Json | null;
          scope: string;
        };
        Update: {
          book?: string | null;
          captured_at?: string;
          direction?: string;
          entity_id?: number;
          fixture_id?: number;
          id?: number;
          line?: number;
          market_key?: string;
          odds_decimal?: number;
          raw?: Json | null;
          scope?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          button_text: string;
          checkout_enabled: boolean;
          color: string | null;
          created_at: string;
          currency: string | null;
          description: string;
          features: string[];
          id: string;
          interval: string;
          name: string;
          period: string | null;
          popular: boolean;
          price: string | null;
          price_cents: number | null;
          rank: number | null;
          updated_at: string;
        };
        Insert: {
          button_text?: string;
          checkout_enabled?: boolean;
          color?: string | null;
          created_at?: string;
          currency?: string | null;
          description?: string;
          features?: string[];
          id: string;
          interval?: string;
          name: string;
          period?: string | null;
          popular?: boolean;
          price?: string | null;
          price_cents?: number | null;
          rank?: number | null;
          updated_at?: string;
        };
        Update: {
          button_text?: string;
          checkout_enabled?: boolean;
          color?: string | null;
          created_at?: string;
          currency?: string | null;
          description?: string;
          features?: string[];
          id?: string;
          interval?: string;
          name?: string;
          period?: string | null;
          popular?: boolean;
          price?: string | null;
          price_cents?: number | null;
          rank?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      player_away_stats: {
        Row: {
          accurate_crosses_avg: number | null;
          accurate_passes_avg: number | null;
          accurate_passes_percentage_avg: number | null;
          aerials_avg: number | null;
          aerials_lost_avg: number | null;
          aerials_won_avg: number | null;
          aerials_won_percentage_avg: number | null;
          assists_avg: number | null;
          backward_passes_avg: number | null;
          ball_recovery_avg: number | null;
          big_chances_created_avg: number | null;
          big_chances_missed_avg: number | null;
          blocked_shots_avg: number | null;
          captain_avg: number | null;
          cleansheets_avg: number | null;
          clearances_avg: number | null;
          created_at: string | null;
          dispossessed_avg: number | null;
          dribble_attempts_avg: number | null;
          dribbled_past_avg: number | null;
          duels_lost_avg: number | null;
          duels_won_avg: number | null;
          duels_won_percentage_avg: number | null;
          expected_assists_avg: number | null;
          expected_goals_avg: number | null;
          expected_goals_on_target_avg: number | null;
          expected_goals_prevented_avg: number | null;
          fouls_avg: number | null;
          fouls_drawn_avg: number | null;
          goals_avg: number | null;
          goals_conceded_avg: number | null;
          hit_woodwork_avg: number | null;
          injuries_avg: number | null;
          interceptions_avg: number | null;
          key_passes_avg: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_avg: number | null;
          long_balls_won_avg: number | null;
          long_balls_won_percentage_avg: number | null;
          matches_played: number;
          minutes_played_avg: number | null;
          offsides_avg: number | null;
          passes_avg: number | null;
          passes_in_final_third_avg: number | null;
          penalties_missed_avg: number | null;
          penalties_saved_avg: number | null;
          penalties_scored_avg: number | null;
          penalties_taken_avg: number | null;
          player_id: number;
          possession_lost_avg: number | null;
          rating_avg: number | null;
          red_cards_avg: number | null;
          saves_avg: number | null;
          saves_inside_box_avg: number | null;
          season_id: number | null;
          second_yellow_cards_avg: number | null;
          shots_blocked_avg: number | null;
          shots_blocked_defensive_avg: number | null;
          shots_blocked_offensive_avg: number | null;
          shots_off_target_avg: number | null;
          shots_on_target_avg: number | null;
          shots_total_avg: number | null;
          substitutions_avg: number | null;
          successful_dribbles_avg: number | null;
          tackles_avg: number | null;
          tackles_won_avg: number | null;
          tackles_won_percentage_avg: number | null;
          team_id: number;
          through_balls_avg: number | null;
          through_balls_won_avg: number | null;
          total_accurate_crosses: number | null;
          total_accurate_passes: number;
          total_aerials: number | null;
          total_aerials_lost: number | null;
          total_aerials_won: number;
          total_assists: number | null;
          total_backward_passes: number;
          total_ball_recovery: number | null;
          total_big_chances_created: number | null;
          total_big_chances_missed: number | null;
          total_blocked_shots: number;
          total_captain: number | null;
          total_cleansheets: number | null;
          total_clearances: number;
          total_crosses: number | null;
          total_crosses_avg: number | null;
          total_dispossessed: number | null;
          total_dribble_attempts: number;
          total_dribbled_past: number;
          total_duels_avg: number | null;
          total_duels_lost: number | null;
          total_duels_won: number;
          total_expected_assists: number | null;
          total_expected_goals: number | null;
          total_expected_goals_on_target: number | null;
          total_expected_goals_prevented: number | null;
          total_fouls: number;
          total_fouls_drawn: number;
          total_goals: number | null;
          total_goals_conceded: number | null;
          total_hit_woodwork: number;
          total_injuries: number | null;
          total_interceptions: number;
          total_key_passes: number;
          total_long_balls: number;
          total_long_balls_won: number;
          total_minutes_played: number | null;
          total_offsides: number;
          total_passes: number;
          total_passes_in_final_third: number;
          total_penalties_missed: number | null;
          total_penalties_saved: number | null;
          total_penalties_scored: number | null;
          total_penalties_taken: number | null;
          total_possession_lost: number;
          total_red_cards: number | null;
          total_saves: number;
          total_saves_inside_box: number | null;
          total_second_yellow_cards: number | null;
          total_shots_blocked: number;
          total_shots_blocked_defensive: number | null;
          total_shots_blocked_offensive: number | null;
          total_shots_off_target: number;
          total_shots_on_target: number;
          total_shots_total: number;
          total_substitutions: number | null;
          total_successful_dribbles: number;
          total_tackles: number;
          total_tackles_won: number;
          total_through_balls: number | null;
          total_through_balls_won: number | null;
          total_total_duels: number | null;
          total_touches: number | null;
          total_yellow_cards: number | null;
          touches_avg: number | null;
          yellow_cards_avg: number | null;
        };
        Insert: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number;
          total_assists?: number | null;
          total_backward_passes?: number;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number;
          total_dribbled_past?: number;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number;
          total_fouls_drawn?: number;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number;
          total_injuries?: number | null;
          total_interceptions?: number;
          total_key_passes?: number;
          total_long_balls?: number;
          total_long_balls_won?: number;
          total_minutes_played?: number | null;
          total_offsides?: number;
          total_passes?: number;
          total_passes_in_final_third?: number;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number;
          total_red_cards?: number | null;
          total_saves?: number;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number;
          total_shots_on_target?: number;
          total_shots_total?: number;
          total_substitutions?: number | null;
          total_successful_dribbles?: number;
          total_tackles?: number;
          total_tackles_won?: number;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Update: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played?: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id?: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id?: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number;
          total_assists?: number | null;
          total_backward_passes?: number;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number;
          total_dribbled_past?: number;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number;
          total_fouls_drawn?: number;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number;
          total_injuries?: number | null;
          total_interceptions?: number;
          total_key_passes?: number;
          total_long_balls?: number;
          total_long_balls_won?: number;
          total_minutes_played?: number | null;
          total_offsides?: number;
          total_passes?: number;
          total_passes_in_final_third?: number;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number;
          total_red_cards?: number | null;
          total_saves?: number;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number;
          total_shots_on_target?: number;
          total_shots_total?: number;
          total_substitutions?: number | null;
          total_successful_dribbles?: number;
          total_tackles?: number;
          total_tackles_won?: number;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_team';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      player_away_stats_per90: {
        Row: {
          accurate_crosses_per90: number | null;
          accurate_passes_per90: number | null;
          accurate_passes_percentage_per90: number | null;
          aerials_lost_per90: number | null;
          aerials_per90: number | null;
          aerials_won_per90: number | null;
          aerials_won_percentage_per90: number | null;
          assists_per90: number | null;
          backward_passes_per90: number | null;
          ball_recovery_per90: number | null;
          big_chances_created_per90: number | null;
          big_chances_missed_per90: number | null;
          blocked_shots_per90: number | null;
          captain_per90: number | null;
          cleansheets_per90: number | null;
          clearances_per90: number | null;
          created_at: string | null;
          dispossessed_per90: number | null;
          dribble_attempts_per90: number | null;
          dribbled_past_per90: number | null;
          duels_lost_per90: number | null;
          duels_won_per90: number | null;
          duels_won_percentage_per90: number | null;
          expected_assists_per90: number | null;
          expected_goals_on_target_per90: number | null;
          expected_goals_per90: number | null;
          expected_goals_prevented_per90: number | null;
          fouls_drawn_per90: number | null;
          fouls_per90: number | null;
          goals_conceded_per90: number | null;
          goals_per90: number | null;
          hit_woodwork_per90: number | null;
          injuries_per90: number | null;
          interceptions_per90: number | null;
          key_passes_per90: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_per90: number | null;
          long_balls_won_per90: number | null;
          long_balls_won_percentage_per90: number | null;
          matches_played: number | null;
          minutes_played: number | null;
          offsides_per90: number | null;
          passes_in_final_third_per90: number | null;
          passes_per90: number | null;
          penalties_missed_per90: number | null;
          penalties_saved_per90: number | null;
          penalties_scored_per90: number | null;
          penalties_taken_per90: number | null;
          player_id: number;
          possession_lost_per90: number | null;
          rating_per90: number | null;
          red_cards_per90: number | null;
          saves_inside_box_per90: number | null;
          saves_per90: number | null;
          season_id: number | null;
          second_yellow_cards_per90: number | null;
          shots_blocked_defensive_per90: number | null;
          shots_blocked_offensive_per90: number | null;
          shots_blocked_per90: number | null;
          shots_off_target_per90: number | null;
          shots_on_target_per90: number | null;
          shots_total_per90: number | null;
          substitutions_per90: number | null;
          successful_dribbles_per90: number | null;
          tackles_per90: number | null;
          tackles_won_per90: number | null;
          tackles_won_percentage_per90: number | null;
          team_id: number;
          through_balls_per90: number | null;
          through_balls_won_per90: number | null;
          total_crosses_per90: number | null;
          total_duels_per90: number | null;
          touches_per90: number | null;
          yellow_cards_per90: number | null;
        };
        Insert: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Update: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id?: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id?: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'player_away_stats_per90_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_per90_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_per90_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_away_stats_per90_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      player_general_stats: {
        Row: {
          accurate_crosses_avg: number | null;
          accurate_passes_avg: number | null;
          accurate_passes_percentage_avg: number | null;
          aerials_avg: number | null;
          aerials_lost_avg: number | null;
          aerials_won_avg: number | null;
          aerials_won_percentage_avg: number | null;
          assists_avg: number | null;
          backward_passes_avg: number | null;
          ball_recovery_avg: number | null;
          big_chances_created_avg: number | null;
          big_chances_missed_avg: number | null;
          blocked_shots_avg: number | null;
          captain_avg: number | null;
          cleansheets_avg: number | null;
          clearances_avg: number | null;
          created_at: string | null;
          dispossessed_avg: number | null;
          dribble_attempts_avg: number | null;
          dribbled_past_avg: number | null;
          duels_lost_avg: number | null;
          duels_won_avg: number | null;
          duels_won_percentage_avg: number | null;
          expected_assists_avg: number | null;
          expected_goals_avg: number | null;
          expected_goals_on_target_avg: number | null;
          expected_goals_prevented_avg: number | null;
          fouls_avg: number | null;
          fouls_drawn_avg: number | null;
          goals_avg: number | null;
          goals_conceded_avg: number | null;
          hit_woodwork_avg: number | null;
          injuries_avg: number | null;
          interceptions_avg: number | null;
          key_passes_avg: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_avg: number | null;
          long_balls_won_avg: number | null;
          long_balls_won_percentage_avg: number | null;
          matches_played: number;
          minutes_played_avg: number | null;
          offsides_avg: number | null;
          passes_avg: number | null;
          passes_in_final_third_avg: number | null;
          penalties_missed_avg: number | null;
          penalties_saved_avg: number | null;
          penalties_scored_avg: number | null;
          penalties_taken_avg: number | null;
          player_id: number;
          possession_lost_avg: number | null;
          rating_avg: number | null;
          red_cards_avg: number | null;
          saves_avg: number | null;
          saves_inside_box_avg: number | null;
          season_id: number | null;
          second_yellow_cards_avg: number | null;
          shots_blocked_avg: number | null;
          shots_blocked_defensive_avg: number | null;
          shots_blocked_offensive_avg: number | null;
          shots_off_target_avg: number | null;
          shots_on_target_avg: number | null;
          shots_total_avg: number | null;
          substitutions_avg: number | null;
          successful_dribbles_avg: number | null;
          tackles_avg: number | null;
          tackles_won_avg: number | null;
          tackles_won_percentage_avg: number | null;
          team_id: number;
          through_balls_avg: number | null;
          through_balls_won_avg: number | null;
          total_accurate_crosses: number | null;
          total_accurate_passes: number | null;
          total_aerials: number | null;
          total_aerials_lost: number | null;
          total_aerials_won: number | null;
          total_assists: number | null;
          total_backward_passes: number | null;
          total_ball_recovery: number | null;
          total_big_chances_created: number | null;
          total_big_chances_missed: number | null;
          total_blocked_shots: number | null;
          total_captain: number | null;
          total_cleansheets: number | null;
          total_clearances: number | null;
          total_crosses: number | null;
          total_crosses_avg: number | null;
          total_dispossessed: number | null;
          total_dribble_attempts: number | null;
          total_dribbled_past: number | null;
          total_duels_avg: number | null;
          total_duels_lost: number | null;
          total_duels_won: number | null;
          total_expected_assists: number | null;
          total_expected_goals: number | null;
          total_expected_goals_on_target: number | null;
          total_expected_goals_prevented: number | null;
          total_fouls: number | null;
          total_fouls_drawn: number | null;
          total_goals: number | null;
          total_goals_conceded: number | null;
          total_hit_woodwork: number | null;
          total_injuries: number | null;
          total_interceptions: number | null;
          total_key_passes: number | null;
          total_long_balls: number | null;
          total_long_balls_won: number | null;
          total_minutes_played: number | null;
          total_offsides: number | null;
          total_passes: number | null;
          total_passes_in_final_third: number | null;
          total_penalties_missed: number | null;
          total_penalties_saved: number | null;
          total_penalties_scored: number | null;
          total_penalties_taken: number | null;
          total_possession_lost: number | null;
          total_red_cards: number | null;
          total_saves: number | null;
          total_saves_inside_box: number | null;
          total_second_yellow_cards: number | null;
          total_shots_blocked: number | null;
          total_shots_blocked_defensive: number | null;
          total_shots_blocked_offensive: number | null;
          total_shots_off_target: number | null;
          total_shots_on_target: number | null;
          total_shots_total: number | null;
          total_substitutions: number | null;
          total_successful_dribbles: number | null;
          total_tackles: number | null;
          total_tackles_won: number | null;
          total_through_balls: number | null;
          total_through_balls_won: number | null;
          total_total_duels: number | null;
          total_touches: number | null;
          total_yellow_cards: number | null;
          touches_avg: number | null;
          yellow_cards_avg: number | null;
        };
        Insert: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number | null;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number | null;
          total_assists?: number | null;
          total_backward_passes?: number | null;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number | null;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number | null;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number | null;
          total_dribbled_past?: number | null;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number | null;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number | null;
          total_fouls_drawn?: number | null;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number | null;
          total_injuries?: number | null;
          total_interceptions?: number | null;
          total_key_passes?: number | null;
          total_long_balls?: number | null;
          total_long_balls_won?: number | null;
          total_minutes_played?: number | null;
          total_offsides?: number | null;
          total_passes?: number | null;
          total_passes_in_final_third?: number | null;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number | null;
          total_red_cards?: number | null;
          total_saves?: number | null;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number | null;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number | null;
          total_shots_on_target?: number | null;
          total_shots_total?: number | null;
          total_substitutions?: number | null;
          total_successful_dribbles?: number | null;
          total_tackles?: number | null;
          total_tackles_won?: number | null;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Update: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played?: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id?: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id?: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number | null;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number | null;
          total_assists?: number | null;
          total_backward_passes?: number | null;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number | null;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number | null;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number | null;
          total_dribbled_past?: number | null;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number | null;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number | null;
          total_fouls_drawn?: number | null;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number | null;
          total_injuries?: number | null;
          total_interceptions?: number | null;
          total_key_passes?: number | null;
          total_long_balls?: number | null;
          total_long_balls_won?: number | null;
          total_minutes_played?: number | null;
          total_offsides?: number | null;
          total_passes?: number | null;
          total_passes_in_final_third?: number | null;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number | null;
          total_red_cards?: number | null;
          total_saves?: number | null;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number | null;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number | null;
          total_shots_on_target?: number | null;
          total_shots_total?: number | null;
          total_substitutions?: number | null;
          total_successful_dribbles?: number | null;
          total_tackles?: number | null;
          total_tackles_won?: number | null;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_team';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      player_general_stats_per90: {
        Row: {
          accurate_crosses_per90: number | null;
          accurate_passes_per90: number | null;
          accurate_passes_percentage_per90: number | null;
          aerials_lost_per90: number | null;
          aerials_per90: number | null;
          aerials_won_per90: number | null;
          aerials_won_percentage_per90: number | null;
          assists_per90: number | null;
          backward_passes_per90: number | null;
          ball_recovery_per90: number | null;
          big_chances_created_per90: number | null;
          big_chances_missed_per90: number | null;
          blocked_shots_per90: number | null;
          captain_per90: number | null;
          cleansheets_per90: number | null;
          clearances_per90: number | null;
          created_at: string | null;
          dispossessed_per90: number | null;
          dribble_attempts_per90: number | null;
          dribbled_past_per90: number | null;
          duels_lost_per90: number | null;
          duels_won_per90: number | null;
          duels_won_percentage_per90: number | null;
          expected_assists_per90: number | null;
          expected_goals_on_target_per90: number | null;
          expected_goals_per90: number | null;
          expected_goals_prevented_per90: number | null;
          fouls_drawn_per90: number | null;
          fouls_per90: number | null;
          goals_conceded_per90: number | null;
          goals_per90: number | null;
          hit_woodwork_per90: number | null;
          injuries_per90: number | null;
          interceptions_per90: number | null;
          key_passes_per90: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_per90: number | null;
          long_balls_won_per90: number | null;
          long_balls_won_percentage_per90: number | null;
          matches_played: number | null;
          minutes_played: number | null;
          offsides_per90: number | null;
          passes_in_final_third_per90: number | null;
          passes_per90: number | null;
          penalties_missed_per90: number | null;
          penalties_saved_per90: number | null;
          penalties_scored_per90: number | null;
          penalties_taken_per90: number | null;
          player_id: number;
          possession_lost_per90: number | null;
          rating_per90: number | null;
          red_cards_per90: number | null;
          saves_inside_box_per90: number | null;
          saves_per90: number | null;
          season_id: number | null;
          second_yellow_cards_per90: number | null;
          shots_blocked_defensive_per90: number | null;
          shots_blocked_offensive_per90: number | null;
          shots_blocked_per90: number | null;
          shots_off_target_per90: number | null;
          shots_on_target_per90: number | null;
          shots_total_per90: number | null;
          substitutions_per90: number | null;
          successful_dribbles_per90: number | null;
          tackles_per90: number | null;
          tackles_won_per90: number | null;
          tackles_won_percentage_per90: number | null;
          team_id: number;
          through_balls_per90: number | null;
          through_balls_won_per90: number | null;
          total_crosses_per90: number | null;
          total_duels_per90: number | null;
          touches_per90: number | null;
          yellow_cards_per90: number | null;
        };
        Insert: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Update: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id?: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id?: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'player_general_stats_per90_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_per90_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_per90_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_general_stats_per90_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      player_home_stats: {
        Row: {
          accurate_crosses_avg: number | null;
          accurate_passes_avg: number | null;
          accurate_passes_percentage_avg: number | null;
          aerials_avg: number | null;
          aerials_lost_avg: number | null;
          aerials_won_avg: number | null;
          aerials_won_percentage_avg: number | null;
          assists_avg: number | null;
          backward_passes_avg: number | null;
          ball_recovery_avg: number | null;
          big_chances_created_avg: number | null;
          big_chances_missed_avg: number | null;
          blocked_shots_avg: number | null;
          captain_avg: number | null;
          cleansheets_avg: number | null;
          clearances_avg: number | null;
          created_at: string | null;
          dispossessed_avg: number | null;
          dribble_attempts_avg: number | null;
          dribbled_past_avg: number | null;
          duels_lost_avg: number | null;
          duels_won_avg: number | null;
          duels_won_percentage_avg: number | null;
          expected_assists_avg: number | null;
          expected_goals_avg: number | null;
          expected_goals_on_target_avg: number | null;
          expected_goals_prevented_avg: number | null;
          fouls_avg: number | null;
          fouls_drawn_avg: number | null;
          goals_avg: number | null;
          goals_conceded_avg: number | null;
          hit_woodwork_avg: number | null;
          injuries_avg: number | null;
          interceptions_avg: number | null;
          key_passes_avg: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_avg: number | null;
          long_balls_won_avg: number | null;
          long_balls_won_percentage_avg: number | null;
          matches_played: number;
          minutes_played_avg: number | null;
          offsides_avg: number | null;
          passes_avg: number | null;
          passes_in_final_third_avg: number | null;
          penalties_missed_avg: number | null;
          penalties_saved_avg: number | null;
          penalties_scored_avg: number | null;
          penalties_taken_avg: number | null;
          player_id: number;
          possession_lost_avg: number | null;
          rating_avg: number | null;
          red_cards_avg: number | null;
          saves_avg: number | null;
          saves_inside_box_avg: number | null;
          season_id: number | null;
          second_yellow_cards_avg: number | null;
          shots_blocked_avg: number | null;
          shots_blocked_defensive_avg: number | null;
          shots_blocked_offensive_avg: number | null;
          shots_off_target_avg: number | null;
          shots_on_target_avg: number | null;
          shots_total_avg: number | null;
          substitutions_avg: number | null;
          successful_dribbles_avg: number | null;
          tackles_avg: number | null;
          tackles_won_avg: number | null;
          tackles_won_percentage_avg: number | null;
          team_id: number;
          through_balls_avg: number | null;
          through_balls_won_avg: number | null;
          total_accurate_crosses: number | null;
          total_accurate_passes: number;
          total_aerials: number | null;
          total_aerials_lost: number | null;
          total_aerials_won: number;
          total_assists: number | null;
          total_backward_passes: number;
          total_ball_recovery: number | null;
          total_big_chances_created: number | null;
          total_big_chances_missed: number | null;
          total_blocked_shots: number;
          total_captain: number | null;
          total_cleansheets: number | null;
          total_clearances: number;
          total_crosses: number | null;
          total_crosses_avg: number | null;
          total_dispossessed: number | null;
          total_dribble_attempts: number;
          total_dribbled_past: number;
          total_duels_avg: number | null;
          total_duels_lost: number | null;
          total_duels_won: number;
          total_expected_assists: number | null;
          total_expected_goals: number | null;
          total_expected_goals_on_target: number | null;
          total_expected_goals_prevented: number | null;
          total_fouls: number;
          total_fouls_drawn: number;
          total_goals: number | null;
          total_goals_conceded: number | null;
          total_hit_woodwork: number;
          total_injuries: number | null;
          total_interceptions: number;
          total_key_passes: number;
          total_long_balls: number;
          total_long_balls_won: number;
          total_minutes_played: number | null;
          total_offsides: number;
          total_passes: number;
          total_passes_in_final_third: number;
          total_penalties_missed: number | null;
          total_penalties_saved: number | null;
          total_penalties_scored: number | null;
          total_penalties_taken: number | null;
          total_possession_lost: number;
          total_red_cards: number | null;
          total_saves: number;
          total_saves_inside_box: number | null;
          total_second_yellow_cards: number | null;
          total_shots_blocked: number;
          total_shots_blocked_defensive: number | null;
          total_shots_blocked_offensive: number | null;
          total_shots_off_target: number;
          total_shots_on_target: number;
          total_shots_total: number;
          total_substitutions: number | null;
          total_successful_dribbles: number;
          total_tackles: number;
          total_tackles_won: number;
          total_through_balls: number | null;
          total_through_balls_won: number | null;
          total_total_duels: number | null;
          total_touches: number | null;
          total_yellow_cards: number | null;
          touches_avg: number | null;
          yellow_cards_avg: number | null;
        };
        Insert: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number;
          total_assists?: number | null;
          total_backward_passes?: number;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number;
          total_dribbled_past?: number;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number;
          total_fouls_drawn?: number;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number;
          total_injuries?: number | null;
          total_interceptions?: number;
          total_key_passes?: number;
          total_long_balls?: number;
          total_long_balls_won?: number;
          total_minutes_played?: number | null;
          total_offsides?: number;
          total_passes?: number;
          total_passes_in_final_third?: number;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number;
          total_red_cards?: number | null;
          total_saves?: number;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number;
          total_shots_on_target?: number;
          total_shots_total?: number;
          total_substitutions?: number | null;
          total_successful_dribbles?: number;
          total_tackles?: number;
          total_tackles_won?: number;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Update: {
          accurate_crosses_avg?: number | null;
          accurate_passes_avg?: number | null;
          accurate_passes_percentage_avg?: number | null;
          aerials_avg?: number | null;
          aerials_lost_avg?: number | null;
          aerials_won_avg?: number | null;
          aerials_won_percentage_avg?: number | null;
          assists_avg?: number | null;
          backward_passes_avg?: number | null;
          ball_recovery_avg?: number | null;
          big_chances_created_avg?: number | null;
          big_chances_missed_avg?: number | null;
          blocked_shots_avg?: number | null;
          captain_avg?: number | null;
          cleansheets_avg?: number | null;
          clearances_avg?: number | null;
          created_at?: string | null;
          dispossessed_avg?: number | null;
          dribble_attempts_avg?: number | null;
          dribbled_past_avg?: number | null;
          duels_lost_avg?: number | null;
          duels_won_avg?: number | null;
          duels_won_percentage_avg?: number | null;
          expected_assists_avg?: number | null;
          expected_goals_avg?: number | null;
          expected_goals_on_target_avg?: number | null;
          expected_goals_prevented_avg?: number | null;
          fouls_avg?: number | null;
          fouls_drawn_avg?: number | null;
          goals_avg?: number | null;
          goals_conceded_avg?: number | null;
          hit_woodwork_avg?: number | null;
          injuries_avg?: number | null;
          interceptions_avg?: number | null;
          key_passes_avg?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_avg?: number | null;
          long_balls_won_avg?: number | null;
          long_balls_won_percentage_avg?: number | null;
          matches_played?: number;
          minutes_played_avg?: number | null;
          offsides_avg?: number | null;
          passes_avg?: number | null;
          passes_in_final_third_avg?: number | null;
          penalties_missed_avg?: number | null;
          penalties_saved_avg?: number | null;
          penalties_scored_avg?: number | null;
          penalties_taken_avg?: number | null;
          player_id?: number;
          possession_lost_avg?: number | null;
          rating_avg?: number | null;
          red_cards_avg?: number | null;
          saves_avg?: number | null;
          saves_inside_box_avg?: number | null;
          season_id?: number | null;
          second_yellow_cards_avg?: number | null;
          shots_blocked_avg?: number | null;
          shots_blocked_defensive_avg?: number | null;
          shots_blocked_offensive_avg?: number | null;
          shots_off_target_avg?: number | null;
          shots_on_target_avg?: number | null;
          shots_total_avg?: number | null;
          substitutions_avg?: number | null;
          successful_dribbles_avg?: number | null;
          tackles_avg?: number | null;
          tackles_won_avg?: number | null;
          tackles_won_percentage_avg?: number | null;
          team_id?: number;
          through_balls_avg?: number | null;
          through_balls_won_avg?: number | null;
          total_accurate_crosses?: number | null;
          total_accurate_passes?: number;
          total_aerials?: number | null;
          total_aerials_lost?: number | null;
          total_aerials_won?: number;
          total_assists?: number | null;
          total_backward_passes?: number;
          total_ball_recovery?: number | null;
          total_big_chances_created?: number | null;
          total_big_chances_missed?: number | null;
          total_blocked_shots?: number;
          total_captain?: number | null;
          total_cleansheets?: number | null;
          total_clearances?: number;
          total_crosses?: number | null;
          total_crosses_avg?: number | null;
          total_dispossessed?: number | null;
          total_dribble_attempts?: number;
          total_dribbled_past?: number;
          total_duels_avg?: number | null;
          total_duels_lost?: number | null;
          total_duels_won?: number;
          total_expected_assists?: number | null;
          total_expected_goals?: number | null;
          total_expected_goals_on_target?: number | null;
          total_expected_goals_prevented?: number | null;
          total_fouls?: number;
          total_fouls_drawn?: number;
          total_goals?: number | null;
          total_goals_conceded?: number | null;
          total_hit_woodwork?: number;
          total_injuries?: number | null;
          total_interceptions?: number;
          total_key_passes?: number;
          total_long_balls?: number;
          total_long_balls_won?: number;
          total_minutes_played?: number | null;
          total_offsides?: number;
          total_passes?: number;
          total_passes_in_final_third?: number;
          total_penalties_missed?: number | null;
          total_penalties_saved?: number | null;
          total_penalties_scored?: number | null;
          total_penalties_taken?: number | null;
          total_possession_lost?: number;
          total_red_cards?: number | null;
          total_saves?: number;
          total_saves_inside_box?: number | null;
          total_second_yellow_cards?: number | null;
          total_shots_blocked?: number;
          total_shots_blocked_defensive?: number | null;
          total_shots_blocked_offensive?: number | null;
          total_shots_off_target?: number;
          total_shots_on_target?: number;
          total_shots_total?: number;
          total_substitutions?: number | null;
          total_successful_dribbles?: number;
          total_tackles?: number;
          total_tackles_won?: number;
          total_through_balls?: number | null;
          total_through_balls_won?: number | null;
          total_total_duels?: number | null;
          total_touches?: number | null;
          total_yellow_cards?: number | null;
          touches_avg?: number | null;
          yellow_cards_avg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_team';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      player_home_stats_per90: {
        Row: {
          accurate_crosses_per90: number | null;
          accurate_passes_per90: number | null;
          accurate_passes_percentage_per90: number | null;
          aerials_lost_per90: number | null;
          aerials_per90: number | null;
          aerials_won_per90: number | null;
          aerials_won_percentage_per90: number | null;
          assists_per90: number | null;
          backward_passes_per90: number | null;
          ball_recovery_per90: number | null;
          big_chances_created_per90: number | null;
          big_chances_missed_per90: number | null;
          blocked_shots_per90: number | null;
          captain_per90: number | null;
          cleansheets_per90: number | null;
          clearances_per90: number | null;
          created_at: string | null;
          dispossessed_per90: number | null;
          dribble_attempts_per90: number | null;
          dribbled_past_per90: number | null;
          duels_lost_per90: number | null;
          duels_won_per90: number | null;
          duels_won_percentage_per90: number | null;
          expected_assists_per90: number | null;
          expected_goals_on_target_per90: number | null;
          expected_goals_per90: number | null;
          expected_goals_prevented_per90: number | null;
          fouls_drawn_per90: number | null;
          fouls_per90: number | null;
          goals_conceded_per90: number | null;
          goals_per90: number | null;
          hit_woodwork_per90: number | null;
          injuries_per90: number | null;
          interceptions_per90: number | null;
          key_passes_per90: number | null;
          last_updated: string | null;
          league_id: number | null;
          long_balls_per90: number | null;
          long_balls_won_per90: number | null;
          long_balls_won_percentage_per90: number | null;
          matches_played: number | null;
          minutes_played: number | null;
          offsides_per90: number | null;
          passes_in_final_third_per90: number | null;
          passes_per90: number | null;
          penalties_missed_per90: number | null;
          penalties_saved_per90: number | null;
          penalties_scored_per90: number | null;
          penalties_taken_per90: number | null;
          player_id: number;
          possession_lost_per90: number | null;
          rating_per90: number | null;
          red_cards_per90: number | null;
          saves_inside_box_per90: number | null;
          saves_per90: number | null;
          season_id: number | null;
          second_yellow_cards_per90: number | null;
          shots_blocked_defensive_per90: number | null;
          shots_blocked_offensive_per90: number | null;
          shots_blocked_per90: number | null;
          shots_off_target_per90: number | null;
          shots_on_target_per90: number | null;
          shots_total_per90: number | null;
          substitutions_per90: number | null;
          successful_dribbles_per90: number | null;
          tackles_per90: number | null;
          tackles_won_per90: number | null;
          tackles_won_percentage_per90: number | null;
          team_id: number;
          through_balls_per90: number | null;
          through_balls_won_per90: number | null;
          total_crosses_per90: number | null;
          total_duels_per90: number | null;
          touches_per90: number | null;
          yellow_cards_per90: number | null;
        };
        Insert: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Update: {
          accurate_crosses_per90?: number | null;
          accurate_passes_per90?: number | null;
          accurate_passes_percentage_per90?: number | null;
          aerials_lost_per90?: number | null;
          aerials_per90?: number | null;
          aerials_won_per90?: number | null;
          aerials_won_percentage_per90?: number | null;
          assists_per90?: number | null;
          backward_passes_per90?: number | null;
          ball_recovery_per90?: number | null;
          big_chances_created_per90?: number | null;
          big_chances_missed_per90?: number | null;
          blocked_shots_per90?: number | null;
          captain_per90?: number | null;
          cleansheets_per90?: number | null;
          clearances_per90?: number | null;
          created_at?: string | null;
          dispossessed_per90?: number | null;
          dribble_attempts_per90?: number | null;
          dribbled_past_per90?: number | null;
          duels_lost_per90?: number | null;
          duels_won_per90?: number | null;
          duels_won_percentage_per90?: number | null;
          expected_assists_per90?: number | null;
          expected_goals_on_target_per90?: number | null;
          expected_goals_per90?: number | null;
          expected_goals_prevented_per90?: number | null;
          fouls_drawn_per90?: number | null;
          fouls_per90?: number | null;
          goals_conceded_per90?: number | null;
          goals_per90?: number | null;
          hit_woodwork_per90?: number | null;
          injuries_per90?: number | null;
          interceptions_per90?: number | null;
          key_passes_per90?: number | null;
          last_updated?: string | null;
          league_id?: number | null;
          long_balls_per90?: number | null;
          long_balls_won_per90?: number | null;
          long_balls_won_percentage_per90?: number | null;
          matches_played?: number | null;
          minutes_played?: number | null;
          offsides_per90?: number | null;
          passes_in_final_third_per90?: number | null;
          passes_per90?: number | null;
          penalties_missed_per90?: number | null;
          penalties_saved_per90?: number | null;
          penalties_scored_per90?: number | null;
          penalties_taken_per90?: number | null;
          player_id?: number;
          possession_lost_per90?: number | null;
          rating_per90?: number | null;
          red_cards_per90?: number | null;
          saves_inside_box_per90?: number | null;
          saves_per90?: number | null;
          season_id?: number | null;
          second_yellow_cards_per90?: number | null;
          shots_blocked_defensive_per90?: number | null;
          shots_blocked_offensive_per90?: number | null;
          shots_blocked_per90?: number | null;
          shots_off_target_per90?: number | null;
          shots_on_target_per90?: number | null;
          shots_total_per90?: number | null;
          substitutions_per90?: number | null;
          successful_dribbles_per90?: number | null;
          tackles_per90?: number | null;
          tackles_won_per90?: number | null;
          tackles_won_percentage_per90?: number | null;
          team_id?: number;
          through_balls_per90?: number | null;
          through_balls_won_per90?: number | null;
          total_crosses_per90?: number | null;
          total_duels_per90?: number | null;
          touches_per90?: number | null;
          yellow_cards_per90?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'player_home_stats_per90_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_per90_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_per90_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_home_stats_per90_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      player_mapping_sofascore: {
        Row: {
          internal_player_id: number;
          last_updated: string;
          sofascore_player_id: number;
        };
        Insert: {
          internal_player_id: number;
          last_updated?: string;
          sofascore_player_id: number;
        };
        Update: {
          internal_player_id?: number;
          last_updated?: string;
          sofascore_player_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'player_mapping_sofascore_internal_player_id_fkey';
            columns: ['internal_player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
        ];
      };
      player_stats_match: {
        Row: {
          accurate_crosses: number | null;
          accurate_passes: number | null;
          accurate_passes_percentage: number | null;
          aerials: number | null;
          aerials_lost: number | null;
          aerials_won: number | null;
          aerials_won_percentage: number | null;
          assists: number | null;
          backward_passes: number | null;
          ball_recovery: number | null;
          big_chances_created: number | null;
          big_chances_missed: number | null;
          blocked_shots: number | null;
          captain: boolean | null;
          cleansheets: number | null;
          clearances: number | null;
          created_at: string | null;
          dispossessed: number | null;
          dribble_attempts: number | null;
          dribbled_past: number | null;
          duels_lost: number | null;
          duels_won: number | null;
          duels_won_percentage: number | null;
          expected_assists: number | null;
          expected_goals: number | null;
          expected_goals_on_target: number | null;
          expected_goals_prevented: number | null;
          extra_stats: Json | null;
          fixture_id: number;
          fouls: number | null;
          fouls_drawn: number | null;
          goals: number | null;
          goals_conceded: number | null;
          hit_woodwork: number | null;
          injuries: number | null;
          interceptions: number | null;
          key_passes: number | null;
          long_balls: number | null;
          long_balls_won: number | null;
          long_balls_won_percentage: number | null;
          minutes_played: number | null;
          offsides: number | null;
          passes: number | null;
          passes_in_final_third: number | null;
          penalties_missed: number | null;
          penalties_saved: number | null;
          penalties_scored: number | null;
          penalties_taken: number | null;
          player_id: number;
          player_team_id: number | null;
          possession_lost: number | null;
          rating: number | null;
          red_cards: number | null;
          saves: number | null;
          saves_inside_box: number | null;
          second_yellow_cards: number | null;
          shots_blocked: number | null;
          shots_blocked_defensive: number | null;
          shots_blocked_offensive: number | null;
          shots_off_target: number | null;
          shots_on_target: number | null;
          shots_total: number | null;
          substitutions: number | null;
          successful_dribbles: number | null;
          tackles: number | null;
          tackles_won: number | null;
          tackles_won_percentage: number | null;
          through_balls: number | null;
          through_balls_won: number | null;
          total_crosses: number | null;
          total_duels: number | null;
          touches: number | null;
          updated_at: string | null;
          yellow_cards: number | null;
        };
        Insert: {
          accurate_crosses?: number | null;
          accurate_passes?: number | null;
          accurate_passes_percentage?: number | null;
          aerials?: number | null;
          aerials_lost?: number | null;
          aerials_won?: number | null;
          aerials_won_percentage?: number | null;
          assists?: number | null;
          backward_passes?: number | null;
          ball_recovery?: number | null;
          big_chances_created?: number | null;
          big_chances_missed?: number | null;
          blocked_shots?: number | null;
          captain?: boolean | null;
          cleansheets?: number | null;
          clearances?: number | null;
          created_at?: string | null;
          dispossessed?: number | null;
          dribble_attempts?: number | null;
          dribbled_past?: number | null;
          duels_lost?: number | null;
          duels_won?: number | null;
          duels_won_percentage?: number | null;
          expected_assists?: number | null;
          expected_goals?: number | null;
          expected_goals_on_target?: number | null;
          expected_goals_prevented?: number | null;
          extra_stats?: Json | null;
          fixture_id: number;
          fouls?: number | null;
          fouls_drawn?: number | null;
          goals?: number | null;
          goals_conceded?: number | null;
          hit_woodwork?: number | null;
          injuries?: number | null;
          interceptions?: number | null;
          key_passes?: number | null;
          long_balls?: number | null;
          long_balls_won?: number | null;
          long_balls_won_percentage?: number | null;
          minutes_played?: number | null;
          offsides?: number | null;
          passes?: number | null;
          passes_in_final_third?: number | null;
          penalties_missed?: number | null;
          penalties_saved?: number | null;
          penalties_scored?: number | null;
          penalties_taken?: number | null;
          player_id: number;
          player_team_id?: number | null;
          possession_lost?: number | null;
          rating?: number | null;
          red_cards?: number | null;
          saves?: number | null;
          saves_inside_box?: number | null;
          second_yellow_cards?: number | null;
          shots_blocked?: number | null;
          shots_blocked_defensive?: number | null;
          shots_blocked_offensive?: number | null;
          shots_off_target?: number | null;
          shots_on_target?: number | null;
          shots_total?: number | null;
          substitutions?: number | null;
          successful_dribbles?: number | null;
          tackles?: number | null;
          tackles_won?: number | null;
          tackles_won_percentage?: number | null;
          through_balls?: number | null;
          through_balls_won?: number | null;
          total_crosses?: number | null;
          total_duels?: number | null;
          touches?: number | null;
          updated_at?: string | null;
          yellow_cards?: number | null;
        };
        Update: {
          accurate_crosses?: number | null;
          accurate_passes?: number | null;
          accurate_passes_percentage?: number | null;
          aerials?: number | null;
          aerials_lost?: number | null;
          aerials_won?: number | null;
          aerials_won_percentage?: number | null;
          assists?: number | null;
          backward_passes?: number | null;
          ball_recovery?: number | null;
          big_chances_created?: number | null;
          big_chances_missed?: number | null;
          blocked_shots?: number | null;
          captain?: boolean | null;
          cleansheets?: number | null;
          clearances?: number | null;
          created_at?: string | null;
          dispossessed?: number | null;
          dribble_attempts?: number | null;
          dribbled_past?: number | null;
          duels_lost?: number | null;
          duels_won?: number | null;
          duels_won_percentage?: number | null;
          expected_assists?: number | null;
          expected_goals?: number | null;
          expected_goals_on_target?: number | null;
          expected_goals_prevented?: number | null;
          extra_stats?: Json | null;
          fixture_id?: number;
          fouls?: number | null;
          fouls_drawn?: number | null;
          goals?: number | null;
          goals_conceded?: number | null;
          hit_woodwork?: number | null;
          injuries?: number | null;
          interceptions?: number | null;
          key_passes?: number | null;
          long_balls?: number | null;
          long_balls_won?: number | null;
          long_balls_won_percentage?: number | null;
          minutes_played?: number | null;
          offsides?: number | null;
          passes?: number | null;
          passes_in_final_third?: number | null;
          penalties_missed?: number | null;
          penalties_saved?: number | null;
          penalties_scored?: number | null;
          penalties_taken?: number | null;
          player_id?: number;
          player_team_id?: number | null;
          possession_lost?: number | null;
          rating?: number | null;
          red_cards?: number | null;
          saves?: number | null;
          saves_inside_box?: number | null;
          second_yellow_cards?: number | null;
          shots_blocked?: number | null;
          shots_blocked_defensive?: number | null;
          shots_blocked_offensive?: number | null;
          shots_off_target?: number | null;
          shots_on_target?: number | null;
          shots_total?: number | null;
          substitutions?: number | null;
          successful_dribbles?: number | null;
          tackles?: number | null;
          tackles_won?: number | null;
          tackles_won_percentage?: number | null;
          through_balls?: number | null;
          through_balls_won?: number | null;
          total_crosses?: number | null;
          total_duels?: number | null;
          touches?: number | null;
          updated_at?: string | null;
          yellow_cards?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'player_stats_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_stats_match_player_team_id_fkey';
            columns: ['player_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_stats_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
        ];
      };
      player_transfers: {
        Row: {
          amount: number | null;
          completed: boolean | null;
          data: Json | null;
          date: string | null;
          detailed_position_id: number | null;
          from_team_id: number | null;
          from_team_provider_id: number | null;
          id: number;
          last_updated: string;
          player_id: number;
          position_id: number | null;
          provider_transfer_id: number | null;
          to_team_id: number | null;
          to_team_provider_id: number | null;
        };
        Insert: {
          amount?: number | null;
          completed?: boolean | null;
          data?: Json | null;
          date?: string | null;
          detailed_position_id?: number | null;
          from_team_id?: number | null;
          from_team_provider_id?: number | null;
          id: number;
          last_updated?: string;
          player_id: number;
          position_id?: number | null;
          provider_transfer_id?: number | null;
          to_team_id?: number | null;
          to_team_provider_id?: number | null;
        };
        Update: {
          amount?: number | null;
          completed?: boolean | null;
          data?: Json | null;
          date?: string | null;
          detailed_position_id?: number | null;
          from_team_id?: number | null;
          from_team_provider_id?: number | null;
          id?: number;
          last_updated?: string;
          player_id?: number;
          position_id?: number | null;
          provider_transfer_id?: number | null;
          to_team_id?: number | null;
          to_team_provider_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'player_transfers_from_team_id_fkey';
            columns: ['from_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_transfers_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'player_transfers_to_team_id_fkey';
            columns: ['to_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      players: {
        Row: {
          captain: boolean | null;
          common_name: string | null;
          country_id: number | null;
          data: Json | null;
          date_of_birth: string | null;
          detailed_position_id: number | null;
          display_name: string | null;
          end: string | null;
          firstname: string | null;
          gender: string | null;
          height: number | null;
          id: number;
          image_path: string | null;
          jersey: string | null;
          last_updated: string | null;
          lastname: string | null;
          name: string;
          position_id: number | null;
          sport_id: number | null;
          start: string | null;
          team_id: number | null;
          weight: number | null;
        };
        Insert: {
          captain?: boolean | null;
          common_name?: string | null;
          country_id?: number | null;
          data?: Json | null;
          date_of_birth?: string | null;
          detailed_position_id?: number | null;
          display_name?: string | null;
          end?: string | null;
          firstname?: string | null;
          gender?: string | null;
          height?: number | null;
          id: number;
          image_path?: string | null;
          jersey?: string | null;
          last_updated?: string | null;
          lastname?: string | null;
          name: string;
          position_id?: number | null;
          sport_id?: number | null;
          start?: string | null;
          team_id?: number | null;
          weight?: number | null;
        };
        Update: {
          captain?: boolean | null;
          common_name?: string | null;
          country_id?: number | null;
          data?: Json | null;
          date_of_birth?: string | null;
          detailed_position_id?: number | null;
          display_name?: string | null;
          end?: string | null;
          firstname?: string | null;
          gender?: string | null;
          height?: number | null;
          id?: number;
          image_path?: string | null;
          jersey?: string | null;
          last_updated?: string | null;
          lastname?: string | null;
          name?: string;
          position_id?: number | null;
          sport_id?: number | null;
          start?: string | null;
          team_id?: number | null;
          weight?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_player_team';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_country_id_fkey';
            columns: ['country_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_detailed_position_id_fkey';
            columns: ['detailed_position_id'];
            isOneToOne: false;
            referencedRelation: 'type';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_position_id_fkey';
            columns: ['position_id'];
            isOneToOne: false;
            referencedRelation: 'type';
            referencedColumns: ['id'];
          },
        ];
      };
      prediction_calibrators: {
        Row: {
          brier_after: number | null;
          brier_before: number | null;
          created_at: string;
          id: number;
          kind: string;
          market_key: string;
          model: Json;
          sample_size: number;
          scope: string;
          trained_from: string;
          trained_to: string;
        };
        Insert: {
          brier_after?: number | null;
          brier_before?: number | null;
          created_at?: string;
          id?: number;
          kind: string;
          market_key: string;
          model: Json;
          sample_size: number;
          scope: string;
          trained_from: string;
          trained_to: string;
        };
        Update: {
          brier_after?: number | null;
          brier_before?: number | null;
          created_at?: string;
          id?: number;
          kind?: string;
          market_key?: string;
          model?: Json;
          sample_size?: number;
          scope?: string;
          trained_from?: string;
          trained_to?: string;
        };
        Relationships: [];
      };
      prediction_emissions: {
        Row: {
          calibrator_id: number | null;
          card_id: string;
          confidence: number;
          created_at: string;
          direction: string;
          entity_id: number;
          expected: number;
          fixture_id: number;
          id: number;
          line: number;
          market_key: string;
          meta: Json | null;
          odds_decimal: number | null;
          prob: number;
          prob_cal: number | null;
          prob_raw: number | null;
          scope: string;
          side: string | null;
          team_id: number | null;
        };
        Insert: {
          calibrator_id?: number | null;
          card_id: string;
          confidence: number;
          created_at?: string;
          direction: string;
          entity_id: number;
          expected: number;
          fixture_id: number;
          id?: number;
          line: number;
          market_key: string;
          meta?: Json | null;
          odds_decimal?: number | null;
          prob: number;
          prob_cal?: number | null;
          prob_raw?: number | null;
          scope: string;
          side?: string | null;
          team_id?: number | null;
        };
        Update: {
          calibrator_id?: number | null;
          card_id?: string;
          confidence?: number;
          created_at?: string;
          direction?: string;
          entity_id?: number;
          expected?: number;
          fixture_id?: number;
          id?: number;
          line?: number;
          market_key?: string;
          meta?: Json | null;
          odds_decimal?: number | null;
          prob?: number;
          prob_cal?: number | null;
          prob_raw?: number | null;
          scope?: string;
          side?: string | null;
          team_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'prediction_emissions_calibrator_id_fkey';
            columns: ['calibrator_id'];
            isOneToOne: false;
            referencedRelation: 'prediction_calibrators';
            referencedColumns: ['id'];
          },
        ];
      };
      prediction_settlements: {
        Row: {
          emission_id: number;
          fixture_id: number;
          id: number;
          outcome: string;
          profit_per_unit: number | null;
          settled_at: string;
          settled_value: number | null;
        };
        Insert: {
          emission_id: number;
          fixture_id: number;
          id?: number;
          outcome: string;
          profit_per_unit?: number | null;
          settled_at?: string;
          settled_value?: number | null;
        };
        Update: {
          emission_id?: number;
          fixture_id?: number;
          id?: number;
          outcome?: string;
          profit_per_unit?: number | null;
          settled_at?: string;
          settled_value?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'prediction_settlements_emission_id_fkey';
            columns: ['emission_id'];
            isOneToOne: false;
            referencedRelation: 'prediction_emissions';
            referencedColumns: ['id'];
          },
        ];
      };
      premium_odds: {
        Row: {
          american: number | null;
          bookmaker_id: number;
          dp3: number | null;
          fixture_id: number;
          fractional: string | null;
          handicap: number | null;
          id: number;
          label: string | null;
          last_updated: string;
          latest_bookmaker_update: string | null;
          league_id: number | null;
          market_description: string | null;
          market_id: number;
          name: string | null;
          participants: string | null;
          probability: string | null;
          sort_order: number | null;
          source_created_at: string | null;
          source_updated_at: string | null;
          stopped: boolean;
          total: number | null;
          value: number | null;
          winning: boolean | null;
        };
        Insert: {
          american?: number | null;
          bookmaker_id: number;
          dp3?: number | null;
          fixture_id: number;
          fractional?: string | null;
          handicap?: number | null;
          id: number;
          label?: string | null;
          last_updated?: string;
          latest_bookmaker_update?: string | null;
          league_id?: number | null;
          market_description?: string | null;
          market_id: number;
          name?: string | null;
          participants?: string | null;
          probability?: string | null;
          sort_order?: number | null;
          source_created_at?: string | null;
          source_updated_at?: string | null;
          stopped?: boolean;
          total?: number | null;
          value?: number | null;
          winning?: boolean | null;
        };
        Update: {
          american?: number | null;
          bookmaker_id?: number;
          dp3?: number | null;
          fixture_id?: number;
          fractional?: string | null;
          handicap?: number | null;
          id?: number;
          label?: string | null;
          last_updated?: string;
          latest_bookmaker_update?: string | null;
          league_id?: number | null;
          market_description?: string | null;
          market_id?: number;
          name?: string | null;
          participants?: string | null;
          probability?: string | null;
          sort_order?: number | null;
          source_created_at?: string | null;
          source_updated_at?: string | null;
          stopped?: boolean;
          total?: number | null;
          value?: number | null;
          winning?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: 'premium_odds_bookmaker_fkey';
            columns: ['bookmaker_id'];
            isOneToOne: false;
            referencedRelation: 'bookmakers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'premium_odds_fixture_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'premium_odds_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'premium_odds_market_fkey';
            columns: ['market_id'];
            isOneToOne: false;
            referencedRelation: 'markets';
            referencedColumns: ['id'];
          },
        ];
      };
      processed_fixtures: {
        Row: {
          fixture_id: number;
          processed_at: string | null;
        };
        Insert: {
          fixture_id: number;
          processed_at?: string | null;
        };
        Update: {
          fixture_id?: number;
          processed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'processed_fixtures_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: true;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          birth_date: string;
          country_id: number;
          created_at: string;
          id: string;
          locale: string;
          plan_id: string;
          updated_at: string;
          username: string;
        };
        Insert: {
          birth_date: string;
          country_id: number;
          created_at?: string;
          id: string;
          locale?: string;
          plan_id?: string;
          updated_at?: string;
          username: string;
        };
        Update: {
          birth_date?: string;
          country_id?: number;
          created_at?: string;
          id?: string;
          locale?: string;
          plan_id?: string;
          updated_at?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_country_id_fkey';
            columns: ['country_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_plan_id_fkey';
            columns: ['plan_id'];
            isOneToOne: false;
            referencedRelation: 'plans';
            referencedColumns: ['id'];
          },
        ];
      };
      referee_statistics: {
        Row: {
          avg_fouls_away: number | null;
          avg_fouls_home: number | null;
          avg_fouls_per_match: number | null;
          avg_red_cards_away: number | null;
          avg_red_cards_home: number | null;
          avg_red_cards_per_match: number | null;
          avg_yellow_cards_away: number | null;
          avg_yellow_cards_home: number | null;
          avg_yellow_cards_per_match: number | null;
          created_at: string | null;
          league_id: number;
          matches_count: number;
          referee_id: number;
          season_id: number;
          updated_at: string | null;
        };
        Insert: {
          avg_fouls_away?: number | null;
          avg_fouls_home?: number | null;
          avg_fouls_per_match?: number | null;
          avg_red_cards_away?: number | null;
          avg_red_cards_home?: number | null;
          avg_red_cards_per_match?: number | null;
          avg_yellow_cards_away?: number | null;
          avg_yellow_cards_home?: number | null;
          avg_yellow_cards_per_match?: number | null;
          created_at?: string | null;
          league_id: number;
          matches_count?: number;
          referee_id: number;
          season_id: number;
          updated_at?: string | null;
        };
        Update: {
          avg_fouls_away?: number | null;
          avg_fouls_home?: number | null;
          avg_fouls_per_match?: number | null;
          avg_red_cards_away?: number | null;
          avg_red_cards_home?: number | null;
          avg_red_cards_per_match?: number | null;
          avg_yellow_cards_away?: number | null;
          avg_yellow_cards_home?: number | null;
          avg_yellow_cards_per_match?: number | null;
          created_at?: string | null;
          league_id?: number;
          matches_count?: number;
          referee_id?: number;
          season_id?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_referee_statistics_referee';
            columns: ['referee_id'];
            isOneToOne: true;
            referencedRelation: 'referees';
            referencedColumns: ['id'];
          },
        ];
      };
      referee_team_statistics: {
        Row: {
          avg_fouls_away: number | null;
          avg_fouls_home: number | null;
          avg_fouls_total: number | null;
          avg_red_cards_away: number | null;
          avg_red_cards_home: number | null;
          avg_red_cards_total: number | null;
          avg_yellow_cards_away: number | null;
          avg_yellow_cards_home: number | null;
          avg_yellow_cards_total: number | null;
          created_at: string | null;
          matches_away: number;
          matches_count: number;
          matches_home: number;
          referee_id: number;
          team_id: number;
          updated_at: string | null;
        };
        Insert: {
          avg_fouls_away?: number | null;
          avg_fouls_home?: number | null;
          avg_fouls_total?: number | null;
          avg_red_cards_away?: number | null;
          avg_red_cards_home?: number | null;
          avg_red_cards_total?: number | null;
          avg_yellow_cards_away?: number | null;
          avg_yellow_cards_home?: number | null;
          avg_yellow_cards_total?: number | null;
          created_at?: string | null;
          matches_away?: number;
          matches_count?: number;
          matches_home?: number;
          referee_id: number;
          team_id: number;
          updated_at?: string | null;
        };
        Update: {
          avg_fouls_away?: number | null;
          avg_fouls_home?: number | null;
          avg_fouls_total?: number | null;
          avg_red_cards_away?: number | null;
          avg_red_cards_home?: number | null;
          avg_red_cards_total?: number | null;
          avg_yellow_cards_away?: number | null;
          avg_yellow_cards_home?: number | null;
          avg_yellow_cards_total?: number | null;
          created_at?: string | null;
          matches_away?: number;
          matches_count?: number;
          matches_home?: number;
          referee_id?: number;
          team_id?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_referee_team_statistics_referee';
            columns: ['referee_id'];
            isOneToOne: false;
            referencedRelation: 'referees';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_referee_team_statistics_team';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      referees: {
        Row: {
          common_name: string | null;
          country_id: number | null;
          created_at: string | null;
          display_name: string | null;
          firstname: string | null;
          id: number;
          image_path: string | null;
          lastname: string | null;
          name: string | null;
          updated_at: string | null;
        };
        Insert: {
          common_name?: string | null;
          country_id?: number | null;
          created_at?: string | null;
          display_name?: string | null;
          firstname?: string | null;
          id: number;
          image_path?: string | null;
          lastname?: string | null;
          name?: string | null;
          updated_at?: string | null;
        };
        Update: {
          common_name?: string | null;
          country_id?: number | null;
          created_at?: string | null;
          display_name?: string | null;
          firstname?: string | null;
          id?: number;
          image_path?: string | null;
          lastname?: string | null;
          name?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'referees_country_id_fkey';
            columns: ['country_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
        ];
      };
      seasons: {
        Row: {
          current: boolean | null;
          data: Json | null;
          ending_at: string | null;
          id: number;
          last_updated: string | null;
          league_id: number;
          name: string;
          starting_at: string | null;
        };
        Insert: {
          current?: boolean | null;
          data?: Json | null;
          ending_at?: string | null;
          id: number;
          last_updated?: string | null;
          league_id: number;
          name: string;
          starting_at?: string | null;
        };
        Update: {
          current?: boolean | null;
          data?: Json | null;
          ending_at?: string | null;
          id?: number;
          last_updated?: string | null;
          league_id?: number;
          name?: string;
          starting_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'seasons_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
        ];
      };
      sidelined: {
        Row: {
          category: string | null;
          created_at: string | null;
          fixture_id: number;
          player_id: number;
          team_id: number;
          type_id: number;
          updated_at: string | null;
        };
        Insert: {
          category?: string | null;
          created_at?: string | null;
          fixture_id: number;
          player_id: number;
          team_id: number;
          type_id: number;
          updated_at?: string | null;
        };
        Update: {
          category?: string | null;
          created_at?: string | null;
          fixture_id?: number;
          player_id?: number;
          team_id?: number;
          type_id?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'sidelined_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sidelined_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sidelined_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sidelined_type_id_fkey';
            columns: ['type_id'];
            isOneToOne: false;
            referencedRelation: 'type';
            referencedColumns: ['id'];
          },
        ];
      };
      standings: {
        Row: {
          data: Json | null;
          draw: number | null;
          form: string | null;
          goals_against: number | null;
          goals_for: number | null;
          id: number;
          last_updated: string | null;
          league_id: number | null;
          lost: number | null;
          played: number | null;
          position: number | null;
          points: number | null;
          season_id: number | null;
          team_id: number | null;
          won: number | null;
        };
        Insert: {
          data?: Json | null;
          draw?: number | null;
          form?: string | null;
          goals_against?: number | null;
          goals_for?: number | null;
          id?: number;
          last_updated?: string | null;
          league_id?: number | null;
          lost?: number | null;
          played?: number | null;
          position?: number | null;
          points?: number | null;
          season_id?: number | null;
          team_id?: number | null;
          won?: number | null;
        };
        Update: {
          data?: Json | null;
          draw?: number | null;
          form?: string | null;
          goals_against?: number | null;
          goals_for?: number | null;
          id?: number;
          last_updated?: string | null;
          league_id?: number | null;
          lost?: number | null;
          played?: number | null;
          position?: number | null;
          points?: number | null;
          season_id?: number | null;
          team_id?: number | null;
          won?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'standings_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'standings_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'standings_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_away_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          lineup_expected_shots_for: number | null;
          lineup_expected_shots_per90: number | null;
          matches_played: number | null;
          season_id: number;
          team_id: number;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'team_away_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_away_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_away_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_coaches: {
        Row: {
          active: boolean;
          coach_id: number;
          end: string | null;
          id: number;
          last_updated: string | null;
          position_id: number | null;
          start: string | null;
          team_external_id: number | null;
          team_id: number | null;
          temporary: boolean;
        };
        Insert: {
          active?: boolean;
          coach_id: number;
          end?: string | null;
          id: number;
          last_updated?: string | null;
          position_id?: number | null;
          start?: string | null;
          team_external_id?: number | null;
          team_id?: number | null;
          temporary?: boolean;
        };
        Update: {
          active?: boolean;
          coach_id?: number;
          end?: string | null;
          id?: number;
          last_updated?: string | null;
          position_id?: number | null;
          start?: string | null;
          team_external_id?: number | null;
          team_id?: number | null;
          temporary?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'team_coaches_coach_id_fkey';
            columns: ['coach_id'];
            isOneToOne: false;
            referencedRelation: 'coaches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_coaches_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_colors: {
        Row: {
          id: number;
          primary_color: string | null;
          secondary_color: string | null;
          text_color: string | null;
        };
        Insert: {
          id?: number;
          primary_color?: string | null;
          secondary_color?: string | null;
          text_color?: string | null;
        };
        Update: {
          id?: number;
          primary_color?: string | null;
          secondary_color?: string | null;
          text_color?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_colors_id_fkey';
            columns: ['id'];
            isOneToOne: true;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_general_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          lineup_expected_shots_for: number | null;
          lineup_expected_shots_per90: number | null;
          matches_played: number | null;
          season_id: number;
          team_id: number;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'team_general_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_general_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_general_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_home_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          lineup_expected_shots_for: number | null;
          lineup_expected_shots_per90: number | null;
          matches_played: number | null;
          season_id: number;
          team_id: number;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          lineup_expected_shots_for?: number | null;
          lineup_expected_shots_per90?: number | null;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'team_home_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_home_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_home_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last10_away_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last10_away_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_away_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_away_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last10_general_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last10_general_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_general_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_general_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last10_home_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last10_home_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_home_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last10_home_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last5_away_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last5_away_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_away_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_away_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last5_general_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last5_general_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_general_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_general_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_last5_home_stats: {
        Row: {
          avg_corners_against: number | null;
          avg_corners_for: number | null;
          avg_fouls_against: number | null;
          avg_fouls_for: number | null;
          avg_goals_against: number | null;
          avg_goals_for: number | null;
          avg_interceptions_against: number | null;
          avg_interceptions_for: number | null;
          avg_offsides_against: number | null;
          avg_offsides_for: number | null;
          avg_possession: number | null;
          avg_red_cards_against: number | null;
          avg_red_cards_for: number | null;
          avg_saves_against: number | null;
          avg_saves_for: number | null;
          avg_shots_against: number | null;
          avg_shots_blocked_against: number | null;
          avg_shots_blocked_for: number | null;
          avg_shots_for: number | null;
          avg_shots_inside_against: number | null;
          avg_shots_inside_for: number | null;
          avg_shots_off_against: number | null;
          avg_shots_off_for: number | null;
          avg_shots_on_target_against: number | null;
          avg_shots_on_target_for: number | null;
          avg_shots_outside_against: number | null;
          avg_shots_outside_for: number | null;
          avg_tackles_against: number | null;
          avg_tackles_for: number | null;
          avg_throwins_against: number | null;
          avg_throwins_for: number | null;
          avg_yellow_cards_against: number | null;
          avg_yellow_cards_for: number | null;
          last_updated: string | null;
          league_id: number;
          matches_played: number | null;
          season_id: number;
          team_id: number;
          total_matches: number | null;
        };
        Insert: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id: number;
          matches_played?: number | null;
          season_id: number;
          team_id: number;
          total_matches?: number | null;
        };
        Update: {
          avg_corners_against?: number | null;
          avg_corners_for?: number | null;
          avg_fouls_against?: number | null;
          avg_fouls_for?: number | null;
          avg_goals_against?: number | null;
          avg_goals_for?: number | null;
          avg_interceptions_against?: number | null;
          avg_interceptions_for?: number | null;
          avg_offsides_against?: number | null;
          avg_offsides_for?: number | null;
          avg_possession?: number | null;
          avg_red_cards_against?: number | null;
          avg_red_cards_for?: number | null;
          avg_saves_against?: number | null;
          avg_saves_for?: number | null;
          avg_shots_against?: number | null;
          avg_shots_blocked_against?: number | null;
          avg_shots_blocked_for?: number | null;
          avg_shots_for?: number | null;
          avg_shots_inside_against?: number | null;
          avg_shots_inside_for?: number | null;
          avg_shots_off_against?: number | null;
          avg_shots_off_for?: number | null;
          avg_shots_on_target_against?: number | null;
          avg_shots_on_target_for?: number | null;
          avg_shots_outside_against?: number | null;
          avg_shots_outside_for?: number | null;
          avg_tackles_against?: number | null;
          avg_tackles_for?: number | null;
          avg_throwins_against?: number | null;
          avg_throwins_for?: number | null;
          avg_yellow_cards_against?: number | null;
          avg_yellow_cards_for?: number | null;
          last_updated?: string | null;
          league_id?: number;
          matches_played?: number | null;
          season_id?: number;
          team_id?: number;
          total_matches?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_last5_home_stats_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_home_stats_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_last5_home_stats_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_mapping_sofascore: {
        Row: {
          internal_team_id: number;
          last_updated: string;
          sofascore_team_id: number;
        };
        Insert: {
          internal_team_id: number;
          last_updated?: string;
          sofascore_team_id: number;
        };
        Update: {
          internal_team_id?: number;
          last_updated?: string;
          sofascore_team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'team_mapping_sofascore_internal_team_id_fkey';
            columns: ['internal_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      team_memberships: {
        Row: {
          end_date: string | null;
          id: number;
          last_seen_at: string;
          league_id: number | null;
          player_id: number;
          season_id: number | null;
          start_date: string;
          team_id: number;
        };
        Insert: {
          end_date?: string | null;
          id?: number;
          last_seen_at?: string;
          league_id?: number | null;
          player_id: number;
          season_id?: number | null;
          start_date?: string;
          team_id: number;
        };
        Update: {
          end_date?: string | null;
          id?: number;
          last_seen_at?: string;
          league_id?: number | null;
          player_id?: number;
          season_id?: number | null;
          start_date?: string;
          team_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'team_memberships_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_memberships_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_memberships_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      teams: {
        Row: {
          city: string | null;
          country: number | null;
          data: Json | null;
          founded: number | null;
          id: number;
          last_updated: string | null;
          league_id: number | null;
          logo: string | null;
          name: string;
          players_loaded: boolean | null;
          short_code: string | null;
          venue_capacity: number | null;
          venue_name: string | null;
        };
        Insert: {
          city?: string | null;
          country?: number | null;
          data?: Json | null;
          founded?: number | null;
          id: number;
          last_updated?: string | null;
          league_id?: number | null;
          logo?: string | null;
          name: string;
          players_loaded?: boolean | null;
          short_code?: string | null;
          venue_capacity?: number | null;
          venue_name?: string | null;
        };
        Update: {
          city?: string | null;
          country?: number | null;
          data?: Json | null;
          founded?: number | null;
          id?: number;
          last_updated?: string | null;
          league_id?: number | null;
          logo?: string | null;
          name?: string;
          players_loaded?: boolean | null;
          short_code?: string | null;
          venue_capacity?: number | null;
          venue_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_country_foreign';
            columns: ['country'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'teams_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
        ];
      };
      type: {
        Row: {
          id: number;
          last_updated: string | null;
          name: string;
          stat_group: string | null;
        };
        Insert: {
          id: number;
          last_updated?: string | null;
          name: string;
          stat_group?: string | null;
        };
        Update: {
          id?: number;
          last_updated?: string | null;
          name?: string;
          stat_group?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      home_leagues_with_colors: {
        Row: {
          background_color: string | null;
          country_code: string | null;
          country_continent: string | null;
          country_flag: string | null;
          country_id: number | null;
          country_name: string | null;
          current_season_name: string | null;
          id: number;
          logo: string | null;
          name: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      _player_stats_scope_raw: {
        Args: { p_fixture_id: number; p_scope: string };
        Returns: {
          avg_rating: number;
          league_id: number;
          matches_played: number;
          minutes_total: number;
          player_id: number;
          season_id: number;
          sum_accurate_passes: number;
          sum_aerials_lost: number;
          sum_aerials_won: number;
          sum_assists: number;
          sum_backward_passes: number;
          sum_ball_recovery: number;
          sum_clearances: number;
          sum_dribble_attempts: number;
          sum_dribbled_past: number;
          sum_duels_lost: number;
          sum_duels_won: number;
          sum_fouls: number;
          sum_fouls_drawn: number;
          sum_goals: number;
          sum_interceptions: number;
          sum_key_passes: number;
          sum_long_balls: number;
          sum_long_balls_won: number;
          sum_passes: number;
          sum_passes_in_final_third: number;
          sum_possession_lost: number;
          sum_red_cards: number;
          sum_saves: number;
          sum_shots_off_target: number;
          sum_shots_on_target: number;
          sum_shots_total: number;
          sum_successful_dribbles: number;
          sum_tackles: number;
          sum_tackles_won: number;
          sum_total_duels: number;
          sum_yellow_cards: number;
          team_id: number;
        }[];
      };
      compute_team_formation: {
        Args: { p_fixture_id: number; p_team_id: number };
        Returns: string;
      };
      get_prediction_fixture_team_packs: {
        Args: { p_fixture_id: number };
        Returns: {
          away_prior_attacks: number | null;
          away_prior_corners: number | null;
          away_prior_crosses: number | null;
          away_prior_dangerous_attacks: number | null;
          away_prior_fouls: number | null;
          away_prior_offsides: number | null;
          away_prior_possession_pct: number | null;
          away_prior_red_cards: number | null;
          away_prior_sample_matches: number;
          away_prior_shots: number | null;
          away_prior_shots_on_target: number | null;
          away_prior_tackles: number | null;
          away_prior_xg: number | null;
          away_prior_yellow_cards: number | null;
          away_recent_attacks: number | null;
          away_recent_corners: number | null;
          away_recent_crosses: number | null;
          away_recent_dangerous_attacks: number | null;
          away_recent_fouls: number | null;
          away_recent_offsides: number | null;
          away_recent_possession_pct: number | null;
          away_recent_red_cards: number | null;
          away_recent_sample_matches: number;
          away_recent_shots: number | null;
          away_recent_shots_on_target: number | null;
          away_recent_tackles: number | null;
          away_recent_xg: number | null;
          away_recent_yellow_cards: number | null;
          away_referee_factor_fouls: number | null;
          away_referee_factor_red_cards: number | null;
          away_referee_factor_yellow_cards: number | null;
          fixture_date: string | null;
          fixture_id: number;
          fixture_status: string | null;
          home_prior_attacks: number | null;
          home_prior_corners: number | null;
          home_prior_crosses: number | null;
          home_prior_dangerous_attacks: number | null;
          home_prior_fouls: number | null;
          home_prior_offsides: number | null;
          home_prior_possession_pct: number | null;
          home_prior_red_cards: number | null;
          home_prior_sample_matches: number;
          home_prior_shots: number | null;
          home_prior_shots_on_target: number | null;
          home_prior_tackles: number | null;
          home_prior_xg: number | null;
          home_prior_yellow_cards: number | null;
          home_recent_attacks: number | null;
          home_recent_corners: number | null;
          home_recent_crosses: number | null;
          home_recent_dangerous_attacks: number | null;
          home_recent_fouls: number | null;
          home_recent_offsides: number | null;
          home_recent_possession_pct: number | null;
          home_recent_red_cards: number | null;
          home_recent_sample_matches: number;
          home_recent_shots: number | null;
          home_recent_shots_on_target: number | null;
          home_recent_tackles: number | null;
          home_recent_xg: number | null;
          home_recent_yellow_cards: number | null;
          home_referee_factor_fouls: number | null;
          home_referee_factor_red_cards: number | null;
          home_referee_factor_yellow_cards: number | null;
          home_team_id: number;
          league_id: number;
          referee_base_fouls_total: number | null;
          referee_base_red_cards_total: number | null;
          referee_base_yellow_cards_total: number | null;
          referee_id: number | null;
          referee_matches_count: number | null;
          referee_team_adjusted_fouls_total: number | null;
          referee_team_adjusted_red_cards_total: number | null;
          referee_team_adjusted_yellow_cards_total: number | null;
          season_id: number | null;
          away_team_id: number;
        }[];
      };
      get_prediction_fixture_player_packs: {
        Args: {
          p_fixture_id: number;
          p_prior_match_limit?: number;
          p_recent_match_limit?: number;
        };
        Returns: {
          away_team_id: number;
          candidate_source: string;
          fixture_id: number;
          home_team_id: number;
          is_goalkeeper: boolean;
          is_starter: boolean;
          league_id: number;
          player_id: number;
          player_image_path: string | null;
          player_name: string;
          position_group: string;
          prior_accurate_pass_pct: number | null;
          prior_aerials_won_per90: number | null;
          prior_duels_won_per90: number | null;
          prior_fouls_drawn_per90: number | null;
          prior_fouls_per90: number | null;
          prior_interceptions_per90: number | null;
          prior_key_passes_per90: number | null;
          prior_offsides_per90: number | null;
          prior_passes_per90: number | null;
          prior_sample_matches: number;
          prior_saves_per90: number | null;
          prior_shots_on_target_per90: number | null;
          prior_shots_per90: number | null;
          prior_successful_dribbles_per90: number | null;
          prior_tackles_per90: number | null;
          prior_xa_per90: number | null;
          prior_xg_per90: number | null;
          prior_yellow_cards_per90: number | null;
          recent_accurate_pass_pct: number | null;
          recent_aerials_won_per90: number | null;
          recent_duels_won_per90: number | null;
          recent_expected_minutes: number | null;
          recent_fouls_drawn_per90: number | null;
          recent_fouls_per90: number | null;
          recent_interceptions_per90: number | null;
          recent_key_passes_per90: number | null;
          recent_offsides_per90: number | null;
          recent_passes_per90: number | null;
          recent_sample_matches: number;
          recent_saves_per90: number | null;
          recent_shots_on_target_per90: number | null;
          recent_shots_per90: number | null;
          recent_successful_dribbles_per90: number | null;
          recent_tackles_per90: number | null;
          recent_xa_per90: number | null;
          recent_xg_per90: number | null;
          recent_yellow_cards_per90: number | null;
          season_id: number | null;
          team_id: number;
        }[];
      };
      get_match_ai_context: { Args: { p_fixture_id: number }; Returns: Json };
      get_team_header: {
        Args: { p_team_id: number };
        Returns: {
          competition_options: Json | null;
          team: Json | null;
        }[];
      };
      get_player_header: {
        Args: { p_player_id: number };
        Returns: {
          competition_options: Json | null;
          player: Json | null;
        }[];
      };
      get_league_header: {
        Args: { p_league_id: number };
        Returns: {
          league: Json | null;
        }[];
      };
      get_match_header: {
        Args: { p_match_id: number };
        Returns: {
          events: Json | null;
          match: Json | null;
          penalty_shootout: Json | null;
        }[];
      };
      get_player_superpowers: {
        Args: {
          p_league_id: number;
          p_player_id: number;
          p_season_id?: number | null;
        };
        Returns: {
          euro_rank: number | null;
          euro_sample_size: number;
          is_goalkeeper_metric: boolean;
          league_id: number;
          league_name: string | null;
          league_rank: number | null;
          league_sample_size: number;
          metric_key: string;
          player_id: number;
          position_id: number | null;
          position_name: string | null;
          scope: string | null;
          season_id: number | null;
          value: number;
        }[];
      };
      get_player_synopsis_summary: {
        Args: {
          p_league_ids?: number[] | null;
          p_player_id: number;
          p_scope_mode?: string;
          p_scope_pairs?: Json | null;
          p_single_league_id?: number | null;
          p_single_season_id?: number | null;
        };
        Returns: {
          general_stats: Json | null;
          missing_flags: Json | null;
          overview: Json | null;
          season_stats: Json | null;
          sidelined_count: number;
          used_season_fallback: boolean | null;
        }[];
      };
      get_player_form_matches: {
        Args: {
          p_league_ids?: number[] | null;
          p_limit_count?: number | null;
          p_player_id: number;
          p_season_id?: number | null;
          p_scope_pairs?: Json | null;
          p_team_id: number;
        };
        Returns: {
          away_team_id: number;
          away_team_logo: string | null;
          away_team_name: string | null;
          date: string;
          home_team_id: number;
          home_team_logo: string | null;
          home_team_name: string | null;
          id: number;
          league_id: number | null;
          lineup_type_id: number | null;
          minutes_played: number | null;
          rating: number | null;
          round: string | null;
          score_away: number | null;
          score_home: number | null;
          season_id: number | null;
          sidelined_category: string | null;
          sidelined_type_id: number | null;
          sidelined_type_name: string | null;
          status: string | null;
        }[];
      };
      get_team_overview: {
        Args: {
          p_league_ids?: number[] | null;
          p_recent_match_limit?: number;
          p_scope_mode?: string;
          p_single_league_id?: number | null;
          p_single_season_id?: number | null;
          p_team_id: number;
        };
        Returns: {
          insight_facts: Json | null;
          leaders: Json | null;
          performance_highlights: Json | null;
          recent_matches: Json | null;
          used_season_fallback: boolean | null;
        }[];
      };
      get_team_shot_heatmap_coordinates: {
        Args: {
          p_direction?: string;
          p_league_ids?: number[] | null;
          p_scope_mode?: string;
          p_single_league_id?: number | null;
          p_single_season_id?: number | null;
          p_team_id: number;
        };
        Returns: {
          fixture_id: number;
          is_against: boolean;
          league_id: number | null;
          playercoordinates_x: number;
          playercoordinates_y: number;
          season_id: number | null;
          shooting_team_id: number;
          shot_id: number;
          shottype: string;
          used_season_fallback: boolean;
        }[];
      };
      get_team_ideal_formation: {
        Args: {
          p_league_ids?: number[] | null;
          p_scope_mode?: string;
          p_single_league_id?: number | null;
          p_single_season_id?: number | null;
          p_team_id: number;
        };
        Returns: {
          formation: string | null;
          formation_occurrences: number | null;
          positions: Json | null;
          sample_matches: number | null;
          used_season_fallback: boolean | null;
        }[];
      };
      get_team_roster: {
        Args: { p_team_id: number };
        Returns: {
          coach: Json | null;
          data_completeness: Json | null;
          players: Json | null;
        }[];
      };
      home_search_entities: {
        Args: { limit_count?: number; search_text: string };
        Returns: {
          id: number;
          image: string;
          name: string;
          rank: number;
          team_name: string;
          type: string;
        }[];
      };
      referee_results_by_league: {
        Args: { league_id: number; season_id?: number | null };
        Returns: {
          away_win_count: number;
          away_win_pct: number;
          draw_count: number;
          draw_pct: number;
          home_win_count: number;
          home_win_pct: number;
          league_away_win_pct: number;
          league_draw_pct: number;
          league_home_win_pct: number;
          league_total_matches: number;
          matches_count: number;
          referee_id: number;
        }[];
      };
      referees_by_league: {
        Args: { league_id: number; season_id?: number | null };
        Returns: {
          common_name: string | null;
          country_id: number | null;
          id: number;
          referee_statistics: Json | null;
        }[];
      };
      get_league_player_statistics_dataset: {
        Args: {
          p_categories?: string[] | null;
          p_league_id: number;
          p_limit_count?: number;
          p_min_matches?: number;
          p_season_id?: number | null;
        };
        Returns: {
          category_key: string;
          category_sample_count: number;
          country_id: number | null;
          matches_played: number | null;
          min_matches_blocked: boolean;
          player_display_name: string | null;
          player_id: number | null;
          player_name: string | null;
          player_photo_url: string | null;
          row_rank: number | null;
          stat_value: number | null;
          team_id: number | null;
          team_logo_url: string | null;
          team_name: string | null;
        }[];
      };
      get_league_open_fixtures_with_odds: {
        Args: {
          p_league_id: number;
          p_limit_count?: number | null;
          p_season_id?: number | null;
        };
        Returns: {
          away_team_id: number | null;
          away_team_logo: string | null;
          away_team_name: string | null;
          date: string;
          home_team_id: number | null;
          home_team_logo: string | null;
          home_team_name: string | null;
          id: number;
          league_id: number;
          round: string | null;
          season_id: number | null;
          status: string | null;
        }[];
      };
      get_league_matchday: {
        Args: {
          p_league_id: number;
          p_mode?: string;
          p_season_id?: number | null;
          p_selected_round?: string | null;
          p_window_end?: string | null;
          p_window_start?: string | null;
        };
        Returns: {
          default_round: string | null;
          fixtures: Json | null;
          rounds: Json | null;
          selected_round: string | null;
        }[];
      };
      get_league_team_cross_averages: {
        Args: { p_league_id: number; p_season_id?: number | null };
        Returns: {
          crosses_avg: number;
          sample_matches: number;
          team_id: number;
          team_logo_url: string | null;
          team_name: string | null;
        }[];
      };
      search_research_players: {
        Args: {
          avg_threshold?: number;
          category?: string;
          league_id: number;
          limit_count?: number;
          min_matches?: number;
          min_no_event_matches?: number;
          position_type_id?: number | null;
          season_id?: number | null;
        };
        Returns: {
          category_avg: number | null;
          delay_matches: number;
          delay_minutes: number;
          last_away_team_id: number | null;
          last_away_team_logo_url: string | null;
          last_away_team_name: string | null;
          last_fixture_date: string | null;
          last_fixture_id: number | null;
          last_home_team_id: number | null;
          last_home_team_logo_url: string | null;
          last_home_team_name: string | null;
          next_away_team_id: number | null;
          next_away_team_logo_url: string | null;
          next_away_team_name: string | null;
          next_fixture_date: string | null;
          next_fixture_id: number | null;
          next_home_team_id: number | null;
          next_home_team_logo_url: string | null;
          next_home_team_name: string | null;
          player_id: number;
          player_name: string | null;
          player_photo_url: string | null;
          team_id: number | null;
          team_logo_url: string | null;
          team_name: string | null;
        }[];
      };
      get_winai_dashboard_metrics: { Args: never; Returns: Json };
      get_winai_bankroll_bets_page: {
        Args: { cursor?: string; limit_count?: number };
        Returns: Json;
      };
      get_winai_valuebets_page: {
        Args: { cursor?: string; limit_count?: number; outcome_filter?: string };
        Returns: Json;
      };
      get_winai_schedina_candidates: {
        Args: { limit_count?: number };
        Returns: Json;
      };
      normalize_percentage: { Args: { p: number }; Returns: number };
      normalize_rating: { Args: { p: number }; Returns: number };
      recompute_player_aggregates_for_player_team: {
        Args: {
          p_league_id: number;
          p_player_id: number;
          p_season_id: number;
          p_team_id: number;
        };
        Returns: undefined;
      };
      recompute_team_goals_stats: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number };
        Returns: undefined;
      };
      recompute_team_stats_for_team: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number };
        Returns: undefined;
      };
      refresh_player_per90_stats: { Args: never; Returns: undefined };
      refresh_player_stats_for_fixture: {
        Args: { p_fixture_id: number };
        Returns: undefined;
      };
      refresh_standings_for_fixture: {
        Args: { p_fixture_id: number; p_form_matches?: number };
        Returns: undefined;
      };
      refresh_team_stats_for_fixture: {
        Args: { p_fixture_id: number };
        Returns: undefined;
      };
      refresh_team_stats_from_fixture: {
        Args: { p_fixture_id: number };
        Returns: undefined;
      };
      sync_fixture_formation: {
        Args: { p_fixture_id: number; p_team_id: number };
        Returns: undefined;
      };
      sync_lineups_for_fixture: {
        Args: { p_fixture_id: number; p_rows: Json };
        Returns: undefined;
      };
      update_referee_stats_from_fixture: {
        Args: { fixture_id: number };
        Returns: undefined;
      };
      update_team_stats_for_fixture: {
        Args: { p_fixture_id: number };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
