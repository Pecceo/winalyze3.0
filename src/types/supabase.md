export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      ballcoordinates: {
        Row: {
          bodypart: string | null
          fixture_id: number | null
          goalmouthcoordinates_x: number | null
          goalmouthcoordinates_y: number | null
          goalmouthcoordinates_z: number | null
          id: number
          last_updated: string
          player_id: number | null
          playercoordinates_x: number | null
          playercoordinates_y: number | null
          shottype: string | null
          situation: string | null
          team_id: number | null
          time: number | null
        }
        Insert: {
          bodypart?: string | null
          fixture_id?: number | null
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          id?: number
          last_updated?: string
          player_id?: number | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          shottype?: string | null
          situation?: string | null
          team_id?: number | null
          time?: number | null
        }
        Update: {
          bodypart?: string | null
          fixture_id?: number | null
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          id?: number
          last_updated?: string
          player_id?: number | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          shottype?: string | null
          situation?: string | null
          team_id?: number | null
          time?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ballcoordinates_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ballcoordinates_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ballcoordinates_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      coaches: {
        Row: {
          common_name: string | null
          country_id: number | null
          date_of_birth: string | null
          display_name: string | null
          end: string | null
          firstname: string | null
          gender: string | null
          height: number | null
          id: number
          image_path: string | null
          last_updated: string | null
          lastname: string | null
          name: string | null
          nationality_id: number | null
          player_id: number | null
          raw: Json | null
          sport_id: number
          start: string | null
          team_id: number | null
          weight: number | null
        }
        Insert: {
          common_name?: string | null
          country_id?: number | null
          date_of_birth?: string | null
          display_name?: string | null
          end?: string | null
          firstname?: string | null
          gender?: string | null
          height?: number | null
          id: number
          image_path?: string | null
          last_updated?: string | null
          lastname?: string | null
          name?: string | null
          nationality_id?: number | null
          player_id?: number | null
          raw?: Json | null
          sport_id?: number
          start?: string | null
          team_id?: number | null
          weight?: number | null
        }
        Update: {
          common_name?: string | null
          country_id?: number | null
          date_of_birth?: string | null
          display_name?: string | null
          end?: string | null
          firstname?: string | null
          gender?: string | null
          height?: number | null
          id?: number
          image_path?: string | null
          last_updated?: string | null
          lastname?: string | null
          name?: string | null
          nationality_id?: number | null
          player_id?: number | null
          raw?: Json | null
          sport_id?: number
          start?: string | null
          team_id?: number | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coaches_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaches_nationality_id_fkey"
            columns: ["nationality_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string | null
          continent: string | null
          continent_id: number | null
          flag_image: string | null
          id: number
          last_updated: string | null
          name: string
        }
        Insert: {
          code?: string | null
          continent?: string | null
          continent_id?: number | null
          flag_image?: string | null
          id: number
          last_updated?: string | null
          name: string
        }
        Update: {
          code?: string | null
          continent?: string | null
          continent_id?: number | null
          flag_image?: string | null
          id?: number
          last_updated?: string | null
          name?: string
        }
        Relationships: []
      }
      dispersion_factors: {
        Row: {
          created_at: string | null
          id: number
          league_id: number
          n_matches: number | null
          phi: number
          season_bucket: string | null
          stat: string
        }
        Insert: {
          created_at?: string | null
          id?: number
          league_id: number
          n_matches?: number | null
          phi: number
          season_bucket?: string | null
          stat: string
        }
        Update: {
          created_at?: string | null
          id?: number
          league_id?: number
          n_matches?: number | null
          phi?: number
          season_bucket?: string | null
          stat?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string | null
          fixture_id: number
          id: number
          info: string | null
          last_updated: string | null
          minute: number | null
          participant_id: number | null
          player_id: number | null
          related_player_id: number | null
          type: number
        }
        Insert: {
          created_at?: string | null
          fixture_id: number
          id: number
          info?: string | null
          last_updated?: string | null
          minute?: number | null
          participant_id?: number | null
          player_id?: number | null
          related_player_id?: number | null
          type: number
        }
        Update: {
          created_at?: string | null
          fixture_id?: number
          id?: number
          info?: string | null
          last_updated?: string | null
          minute?: number | null
          participant_id?: number | null
          player_id?: number | null
          related_player_id?: number | null
          type?: number
        }
        Relationships: [
          {
            foreignKeyName: "events_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_related_player_id_fkey"
            columns: ["related_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_type_fkey"
            columns: ["type"]
            isOneToOne: false
            referencedRelation: "type"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures: {
        Row: {
          away_team_id: number | null
          data: Json | null
          date: string | null
          home_team_id: number | null
          id: number
          last_updated: string | null
          league_id: number | null
          referee_id: number | null
          round: string | null
          score_away: number | null
          score_home: number | null
          season_id: number | null
          sofascore_url: string | null
          status: string | null
        }
        Insert: {
          away_team_id?: number | null
          data?: Json | null
          date?: string | null
          home_team_id?: number | null
          id: number
          last_updated?: string | null
          league_id?: number | null
          referee_id?: number | null
          round?: string | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          sofascore_url?: string | null
          status?: string | null
        }
        Update: {
          away_team_id?: number | null
          data?: Json | null
          date?: string | null
          home_team_id?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          referee_id?: number | null
          round?: string | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          sofascore_url?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_fixtures_referee"
            columns: ["referee_id"]
            isOneToOne: false
            referencedRelation: "referees"
            referencedColumns: ["id"]
          },
        ]
      }
      frequent_lineups: {
        Row: {
          formation_field: string | null
          last_updated: string | null
          player_id: number
          team_id: number
        }
        Insert: {
          formation_field?: string | null
          last_updated?: string | null
          player_id: number
          team_id: number
        }
        Update: {
          formation_field?: string | null
          last_updated?: string | null
          player_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "frequent_lineups_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "frequent_lineups_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      league_colors: {
        Row: {
          background_color: string | null
          id: number
          text_color: string | null
        }
        Insert: {
          background_color?: string | null
          id?: number
          text_color?: string | null
        }
        Update: {
          background_color?: string | null
          id?: number
          text_color?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "league_colors_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_teams: {
        Row: {
          created_at: string | null
          id: number
          league_id: number
          season_id: number
          team_id: number
        }
        Insert: {
          created_at?: string | null
          id?: number
          league_id: number
          season_id: number
          team_id: number
        }
        Update: {
          created_at?: string | null
          id?: number
          league_id?: number
          season_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_teams_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          country: number | null
          current_season_id: number | null
          current_season_name: string | null
          data: Json | null
          ending_at: string | null
          id: number
          last_updated: string | null
          logo: string | null
          name: string
          season: number | null
          starting_at: string | null
        }
        Insert: {
          country?: number | null
          current_season_id?: number | null
          current_season_name?: string | null
          data?: Json | null
          ending_at?: string | null
          id: number
          last_updated?: string | null
          logo?: string | null
          name: string
          season?: number | null
          starting_at?: string | null
        }
        Update: {
          country?: number | null
          current_season_id?: number | null
          current_season_name?: string | null
          data?: Json | null
          ending_at?: string | null
          id?: number
          last_updated?: string | null
          logo?: string | null
          name?: string
          season?: number | null
          starting_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_leagues_country"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      lineups: {
        Row: {
          fixture_id: number
          formation_field: string | null
          last_updated: string | null
          player_id: number
          team_id: number
          type_id: number
        }
        Insert: {
          fixture_id: number
          formation_field?: string | null
          last_updated?: string | null
          player_id: number
          team_id: number
          type_id: number
        }
        Update: {
          fixture_id?: number
          formation_field?: string | null
          last_updated?: string | null
          player_id?: number
          team_id?: number
          type_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "lineups_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "type"
            referencedColumns: ["id"]
          },
        ]
      }
      match_statistics: {
        Row: {
          corners_away: number | null
          corners_home: number | null
          fixture_id: number
          fouls_away: number | null
          fouls_home: number | null
          interceptions_away: number | null
          interceptions_home: number | null
          last_updated: string | null
          offsides_away: number | null
          offsides_home: number | null
          possession_away: number | null
          possession_home: number | null
          raw_data: Json | null
          red_cards_away: number | null
          red_cards_home: number | null
          saves_away: number | null
          saves_home: number | null
          shots_away: number | null
          shots_blocked_away: number | null
          shots_blocked_home: number | null
          shots_home: number | null
          shots_inside_away: number | null
          shots_inside_home: number | null
          shots_off_away: number | null
          shots_off_home: number | null
          shots_on_target_away: number | null
          shots_on_target_home: number | null
          shots_outside_away: number | null
          shots_outside_home: number | null
          tackles_away: number | null
          tackles_home: number | null
          throwins_away: number | null
          throwins_home: number | null
          yellow_cards_away: number | null
          yellow_cards_home: number | null
        }
        Insert: {
          corners_away?: number | null
          corners_home?: number | null
          fixture_id: number
          fouls_away?: number | null
          fouls_home?: number | null
          interceptions_away?: number | null
          interceptions_home?: number | null
          last_updated?: string | null
          offsides_away?: number | null
          offsides_home?: number | null
          possession_away?: number | null
          possession_home?: number | null
          raw_data?: Json | null
          red_cards_away?: number | null
          red_cards_home?: number | null
          saves_away?: number | null
          saves_home?: number | null
          shots_away?: number | null
          shots_blocked_away?: number | null
          shots_blocked_home?: number | null
          shots_home?: number | null
          shots_inside_away?: number | null
          shots_inside_home?: number | null
          shots_off_away?: number | null
          shots_off_home?: number | null
          shots_on_target_away?: number | null
          shots_on_target_home?: number | null
          shots_outside_away?: number | null
          shots_outside_home?: number | null
          tackles_away?: number | null
          tackles_home?: number | null
          throwins_away?: number | null
          throwins_home?: number | null
          yellow_cards_away?: number | null
          yellow_cards_home?: number | null
        }
        Update: {
          corners_away?: number | null
          corners_home?: number | null
          fixture_id?: number
          fouls_away?: number | null
          fouls_home?: number | null
          interceptions_away?: number | null
          interceptions_home?: number | null
          last_updated?: string | null
          offsides_away?: number | null
          offsides_home?: number | null
          possession_away?: number | null
          possession_home?: number | null
          raw_data?: Json | null
          red_cards_away?: number | null
          red_cards_home?: number | null
          saves_away?: number | null
          saves_home?: number | null
          shots_away?: number | null
          shots_blocked_away?: number | null
          shots_blocked_home?: number | null
          shots_home?: number | null
          shots_inside_away?: number | null
          shots_inside_home?: number | null
          shots_off_away?: number | null
          shots_off_home?: number | null
          shots_on_target_away?: number | null
          shots_on_target_home?: number | null
          shots_outside_away?: number | null
          shots_outside_home?: number | null
          tackles_away?: number | null
          tackles_home?: number | null
          throwins_away?: number | null
          throwins_home?: number | null
          yellow_cards_away?: number | null
          yellow_cards_home?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_statistics_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: true
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      model_params: {
        Row: {
          calibrated: boolean | null
          created_at: string | null
          id: number
          league_id: number | null
          model_name: string
          params: Json
          season_bucket: string | null
          stat: string
        }
        Insert: {
          calibrated?: boolean | null
          created_at?: string | null
          id?: number
          league_id?: number | null
          model_name: string
          params: Json
          season_bucket?: string | null
          stat: string
        }
        Update: {
          calibrated?: boolean | null
          created_at?: string | null
          id?: number
          league_id?: number | null
          model_name?: string
          params?: Json
          season_bucket?: string | null
          stat?: string
        }
        Relationships: []
      }
      news_articles: {
        Row: {
          canonical_links: Json
          canonical_links_count: number
          canonical_source_url: string | null
          clean_text_it: string | null
          clean_text_raw: string | null
          created_at: string
          dedup_key: string
          id: string
          language: string | null
          links: Json
          links_count: number
          published_at: string | null
          source_url: string | null
          summary_it: string | null
          title_it: string | null
          title_raw: string | null
          updated_at: string
        }
        Insert: {
          canonical_links?: Json
          canonical_links_count?: number
          canonical_source_url?: string | null
          clean_text_it?: string | null
          clean_text_raw?: string | null
          created_at?: string
          dedup_key: string
          id?: string
          language?: string | null
          links?: Json
          links_count?: number
          published_at?: string | null
          source_url?: string | null
          summary_it?: string | null
          title_it?: string | null
          title_raw?: string | null
          updated_at?: string
        }
        Update: {
          canonical_links?: Json
          canonical_links_count?: number
          canonical_source_url?: string | null
          clean_text_it?: string | null
          clean_text_raw?: string | null
          created_at?: string
          dedup_key?: string
          id?: string
          language?: string | null
          links?: Json
          links_count?: number
          published_at?: string | null
          source_url?: string | null
          summary_it?: string | null
          title_it?: string | null
          title_raw?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          button_text: string
          checkout_enabled: boolean
          color: string | null
          created_at: string
          currency: string | null
          description: string
          features: string[]
          id: string
          interval: string
          name: string
          period: string | null
          popular: boolean
          price: string | null
          price_cents: number | null
          rank: number | null
          updated_at: string
        }
        Insert: {
          button_text?: string
          checkout_enabled?: boolean
          color?: string | null
          created_at?: string
          currency?: string | null
          description?: string
          features?: string[]
          id: string
          interval?: string
          name: string
          period?: string | null
          popular?: boolean
          price?: string | null
          price_cents?: number | null
          rank?: number | null
          updated_at?: string
        }
        Update: {
          button_text?: string
          checkout_enabled?: boolean
          color?: string | null
          created_at?: string
          currency?: string | null
          description?: string
          features?: string[]
          id?: string
          interval?: string
          name?: string
          period?: string | null
          popular?: boolean
          price?: string | null
          price_cents?: number | null
          rank?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      player_away_stats: {
        Row: {
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          saves_avg: number | null
          season_id: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          total_assists: number | null
          total_duels_avg: number | null
          total_goals: number | null
        }
        Insert: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
        }
        Update: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      player_away_stats_per90: {
        Row: {
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          saves_per90: number | null
          season_id: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          total_duels_per90: number | null
        }
        Insert: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          total_duels_per90?: number | null
        }
        Update: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          total_duels_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_away_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_per90_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_per90_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_away_stats_per90_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      player_general_stats: {
        Row: {
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          saves_avg: number | null
          season_id: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          total_assists: number | null
          total_duels_avg: number | null
          total_goals: number | null
          total_red_cards: number | null
          total_yellow_cards: number | null
        }
        Insert: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
          total_red_cards?: number | null
          total_yellow_cards?: number | null
        }
        Update: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
          total_red_cards?: number | null
          total_yellow_cards?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      player_general_stats_per90: {
        Row: {
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          saves_per90: number | null
          season_id: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          total_duels_per90: number | null
        }
        Insert: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          total_duels_per90?: number | null
        }
        Update: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          total_duels_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_general_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_per90_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_per90_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_general_stats_per90_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      player_home_stats: {
        Row: {
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          saves_avg: number | null
          season_id: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          total_assists: number | null
          total_duels_avg: number | null
          total_goals: number | null
        }
        Insert: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
        }
        Update: {
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          saves_avg?: number | null
          season_id?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          total_assists?: number | null
          total_duels_avg?: number | null
          total_goals?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      player_home_stats_per90: {
        Row: {
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number | null
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          saves_per90: number | null
          season_id: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          total_duels_per90: number | null
        }
        Insert: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          total_duels_per90?: number | null
        }
        Update: {
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number | null
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          saves_per90?: number | null
          season_id?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          total_duels_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_home_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_per90_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_per90_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_home_stats_per90_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      player_mapping_sofascore: {
        Row: {
          internal_player_id: number
          last_updated: string
          sofascore_player_id: number
        }
        Insert: {
          internal_player_id: number
          last_updated?: string
          sofascore_player_id: number
        }
        Update: {
          internal_player_id?: number
          last_updated?: string
          sofascore_player_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_mapping_sofascore_internal_player_id_fkey"
            columns: ["internal_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_stats_match: {
        Row: {
          accurate_passes: number | null
          accurate_passes_percentage: number | null
          aerials: number | null
          aerials_lost: number | null
          aerials_won: number | null
          aerials_won_percentage: number | null
          assists: number | null
          backward_passes: number | null
          ball_recovery: number | null
          clearances: number | null
          created_at: string | null
          dribble_attempts: number | null
          dribbled_past: number | null
          duels_lost: number | null
          duels_won: number | null
          duels_won_percentage: number | null
          fixture_id: number
          fouls: number | null
          fouls_drawn: number | null
          goals: number | null
          interceptions: number | null
          key_passes: number | null
          long_balls: number | null
          long_balls_won: number | null
          long_balls_won_percentage: number | null
          minutes_played: number | null
          passes: number | null
          passes_in_final_third: number | null
          player_id: number
          player_team_id: number | null
          possession_lost: number | null
          rating: number | null
          red_cards: number | null
          saves: number | null
          shots_blocked_defensive: number | null
          shots_blocked_offensive: number | null
          shots_off_target: number | null
          shots_on_target: number | null
          shots_total: number | null
          successful_dribbles: number | null
          tackles: number | null
          tackles_won: number | null
          tackles_won_percentage: number | null
          total_duels: number | null
          touches: number | null
          updated_at: string | null
          yellow_cards: number | null
        }
        Insert: {
          accurate_passes?: number | null
          accurate_passes_percentage?: number | null
          aerials?: number | null
          aerials_lost?: number | null
          aerials_won?: number | null
          aerials_won_percentage?: number | null
          assists?: number | null
          backward_passes?: number | null
          ball_recovery?: number | null
          clearances?: number | null
          created_at?: string | null
          dribble_attempts?: number | null
          dribbled_past?: number | null
          duels_lost?: number | null
          duels_won?: number | null
          duels_won_percentage?: number | null
          fixture_id: number
          fouls?: number | null
          fouls_drawn?: number | null
          goals?: number | null
          interceptions?: number | null
          key_passes?: number | null
          long_balls?: number | null
          long_balls_won?: number | null
          long_balls_won_percentage?: number | null
          minutes_played?: number | null
          passes?: number | null
          passes_in_final_third?: number | null
          player_id: number
          player_team_id?: number | null
          possession_lost?: number | null
          rating?: number | null
          red_cards?: number | null
          saves?: number | null
          shots_blocked_defensive?: number | null
          shots_blocked_offensive?: number | null
          shots_off_target?: number | null
          shots_on_target?: number | null
          shots_total?: number | null
          successful_dribbles?: number | null
          tackles?: number | null
          tackles_won?: number | null
          tackles_won_percentage?: number | null
          total_duels?: number | null
          touches?: number | null
          updated_at?: string | null
          yellow_cards?: number | null
        }
        Update: {
          accurate_passes?: number | null
          accurate_passes_percentage?: number | null
          aerials?: number | null
          aerials_lost?: number | null
          aerials_won?: number | null
          aerials_won_percentage?: number | null
          assists?: number | null
          backward_passes?: number | null
          ball_recovery?: number | null
          clearances?: number | null
          created_at?: string | null
          dribble_attempts?: number | null
          dribbled_past?: number | null
          duels_lost?: number | null
          duels_won?: number | null
          duels_won_percentage?: number | null
          fixture_id?: number
          fouls?: number | null
          fouls_drawn?: number | null
          goals?: number | null
          interceptions?: number | null
          key_passes?: number | null
          long_balls?: number | null
          long_balls_won?: number | null
          long_balls_won_percentage?: number | null
          minutes_played?: number | null
          passes?: number | null
          passes_in_final_third?: number | null
          player_id?: number
          player_team_id?: number | null
          possession_lost?: number | null
          rating?: number | null
          red_cards?: number | null
          saves?: number | null
          shots_blocked_defensive?: number | null
          shots_blocked_offensive?: number | null
          shots_off_target?: number | null
          shots_on_target?: number | null
          shots_total?: number | null
          successful_dribbles?: number | null
          tackles?: number | null
          tackles_won?: number | null
          tackles_won_percentage?: number | null
          total_duels?: number | null
          touches?: number | null
          updated_at?: string | null
          yellow_cards?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_match_player_team_id_fkey"
            columns: ["player_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_transfers: {
        Row: {
          amount: number | null
          completed: boolean | null
          data: Json | null
          date: string | null
          detailed_position_id: number | null
          from_team_id: number | null
          from_team_provider_id: number | null
          id: number
          last_updated: string
          player_id: number
          position_id: number | null
          provider_transfer_id: number | null
          to_team_id: number | null
          to_team_provider_id: number | null
        }
        Insert: {
          amount?: number | null
          completed?: boolean | null
          data?: Json | null
          date?: string | null
          detailed_position_id?: number | null
          from_team_id?: number | null
          from_team_provider_id?: number | null
          id: number
          last_updated?: string
          player_id: number
          position_id?: number | null
          provider_transfer_id?: number | null
          to_team_id?: number | null
          to_team_provider_id?: number | null
        }
        Update: {
          amount?: number | null
          completed?: boolean | null
          data?: Json | null
          date?: string | null
          detailed_position_id?: number | null
          from_team_id?: number | null
          from_team_provider_id?: number | null
          id?: number
          last_updated?: string
          player_id?: number
          position_id?: number | null
          provider_transfer_id?: number | null
          to_team_id?: number | null
          to_team_provider_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_transfers_from_team_id_fkey"
            columns: ["from_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_to_team_id_fkey"
            columns: ["to_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          captain: boolean | null
          common_name: string | null
          country_id: number | null
          data: Json | null
          date_of_birth: string | null
          detailed_position_id: number | null
          display_name: string | null
          end: string | null
          firstname: string | null
          gender: string | null
          height: number | null
          id: number
          image_path: string | null
          jersey: string | null
          last_updated: string | null
          lastname: string | null
          name: string
          position_id: number | null
          sport_id: number | null
          start: string | null
          team_id: number | null
          weight: number | null
        }
        Insert: {
          captain?: boolean | null
          common_name?: string | null
          country_id?: number | null
          data?: Json | null
          date_of_birth?: string | null
          detailed_position_id?: number | null
          display_name?: string | null
          end?: string | null
          firstname?: string | null
          gender?: string | null
          height?: number | null
          id: number
          image_path?: string | null
          jersey?: string | null
          last_updated?: string | null
          lastname?: string | null
          name: string
          position_id?: number | null
          sport_id?: number | null
          start?: string | null
          team_id?: number | null
          weight?: number | null
        }
        Update: {
          captain?: boolean | null
          common_name?: string | null
          country_id?: number | null
          data?: Json | null
          date_of_birth?: string | null
          detailed_position_id?: number | null
          display_name?: string | null
          end?: string | null
          firstname?: string | null
          gender?: string | null
          height?: number | null
          id?: number
          image_path?: string | null
          jersey?: string | null
          last_updated?: string | null
          lastname?: string | null
          name?: string
          position_id?: number | null
          sport_id?: number | null
          start?: string | null
          team_id?: number | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_player_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_detailed_position_id_fkey"
            columns: ["detailed_position_id"]
            isOneToOne: false
            referencedRelation: "type"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "type"
            referencedColumns: ["id"]
          },
        ]
      }
      processed_fixtures: {
        Row: {
          fixture_id: number
          processed_at: string | null
        }
        Insert: {
          fixture_id: number
          processed_at?: string | null
        }
        Update: {
          fixture_id?: number
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processed_fixtures_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: true
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          birth_date: string
          country_id: number
          created_at: string
          id: string
          locale: string
          plan_id: string
          updated_at: string
          username: string
        }
        Insert: {
          birth_date: string
          country_id: number
          created_at?: string
          id: string
          locale?: string
          plan_id?: string
          updated_at?: string
          username: string
        }
        Update: {
          birth_date?: string
          country_id?: number
          created_at?: string
          id?: string
          locale?: string
          plan_id?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      referee_statistics: {
        Row: {
          avg_fouls_away: number | null
          avg_fouls_home: number | null
          avg_fouls_per_match: number | null
          avg_red_cards_away: number | null
          avg_red_cards_home: number | null
          avg_red_cards_per_match: number | null
          avg_yellow_cards_away: number | null
          avg_yellow_cards_home: number | null
          avg_yellow_cards_per_match: number | null
          created_at: string | null
          matches_count: number
          referee_id: number
          updated_at: string | null
        }
        Insert: {
          avg_fouls_away?: number | null
          avg_fouls_home?: number | null
          avg_fouls_per_match?: number | null
          avg_red_cards_away?: number | null
          avg_red_cards_home?: number | null
          avg_red_cards_per_match?: number | null
          avg_yellow_cards_away?: number | null
          avg_yellow_cards_home?: number | null
          avg_yellow_cards_per_match?: number | null
          created_at?: string | null
          matches_count?: number
          referee_id: number
          updated_at?: string | null
        }
        Update: {
          avg_fouls_away?: number | null
          avg_fouls_home?: number | null
          avg_fouls_per_match?: number | null
          avg_red_cards_away?: number | null
          avg_red_cards_home?: number | null
          avg_red_cards_per_match?: number | null
          avg_yellow_cards_away?: number | null
          avg_yellow_cards_home?: number | null
          avg_yellow_cards_per_match?: number | null
          created_at?: string | null
          matches_count?: number
          referee_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_referee_statistics_referee"
            columns: ["referee_id"]
            isOneToOne: true
            referencedRelation: "referees"
            referencedColumns: ["id"]
          },
        ]
      }
      referee_team_statistics: {
        Row: {
          avg_fouls_away: number | null
          avg_fouls_home: number | null
          avg_fouls_total: number | null
          avg_red_cards_away: number | null
          avg_red_cards_home: number | null
          avg_red_cards_total: number | null
          avg_yellow_cards_away: number | null
          avg_yellow_cards_home: number | null
          avg_yellow_cards_total: number | null
          created_at: string | null
          matches_away: number
          matches_count: number
          matches_home: number
          referee_id: number
          team_id: number
          updated_at: string | null
        }
        Insert: {
          avg_fouls_away?: number | null
          avg_fouls_home?: number | null
          avg_fouls_total?: number | null
          avg_red_cards_away?: number | null
          avg_red_cards_home?: number | null
          avg_red_cards_total?: number | null
          avg_yellow_cards_away?: number | null
          avg_yellow_cards_home?: number | null
          avg_yellow_cards_total?: number | null
          created_at?: string | null
          matches_away?: number
          matches_count?: number
          matches_home?: number
          referee_id: number
          team_id: number
          updated_at?: string | null
        }
        Update: {
          avg_fouls_away?: number | null
          avg_fouls_home?: number | null
          avg_fouls_total?: number | null
          avg_red_cards_away?: number | null
          avg_red_cards_home?: number | null
          avg_red_cards_total?: number | null
          avg_yellow_cards_away?: number | null
          avg_yellow_cards_home?: number | null
          avg_yellow_cards_total?: number | null
          created_at?: string | null
          matches_away?: number
          matches_count?: number
          matches_home?: number
          referee_id?: number
          team_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_referee_team_statistics_referee"
            columns: ["referee_id"]
            isOneToOne: false
            referencedRelation: "referees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_referee_team_statistics_team"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      referees: {
        Row: {
          common_name: string | null
          country_id: number | null
          created_at: string | null
          display_name: string | null
          firstname: string | null
          id: number
          image_path: string | null
          lastname: string | null
          name: string | null
          updated_at: string | null
        }
        Insert: {
          common_name?: string | null
          country_id?: number | null
          created_at?: string | null
          display_name?: string | null
          firstname?: string | null
          id: number
          image_path?: string | null
          lastname?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          common_name?: string | null
          country_id?: number | null
          created_at?: string | null
          display_name?: string | null
          firstname?: string | null
          id?: number
          image_path?: string | null
          lastname?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referees_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          current: boolean | null
          data: Json | null
          ending_at: string | null
          id: number
          last_updated: string | null
          league_id: number
          name: string
          starting_at: string | null
        }
        Insert: {
          current?: boolean | null
          data?: Json | null
          ending_at?: string | null
          id: number
          last_updated?: string | null
          league_id: number
          name: string
          starting_at?: string | null
        }
        Update: {
          current?: boolean | null
          data?: Json | null
          ending_at?: string | null
          id?: number
          last_updated?: string | null
          league_id?: number
          name?: string
          starting_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seasons_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      sidelined: {
        Row: {
          category: string | null
          created_at: string | null
          fixture_id: number
          player_id: number
          team_id: number
          type_id: number
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          fixture_id: number
          player_id: number
          team_id: number
          type_id: number
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          fixture_id?: number
          player_id?: number
          team_id?: number
          type_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sidelined_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sidelined_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sidelined_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sidelined_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "type"
            referencedColumns: ["id"]
          },
        ]
      }
      standings: {
        Row: {
          data: Json | null
          draw: number | null
          form: string | null
          goals_against: number | null
          goals_for: number | null
          id: number
          last_updated: string | null
          league_id: number | null
          lost: number | null
          played: number | null
          points: number | null
          season_id: number | null
          team_id: number | null
          won: number | null
        }
        Insert: {
          data?: Json | null
          draw?: number | null
          form?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          lost?: number | null
          played?: number | null
          points?: number | null
          season_id?: number | null
          team_id?: number | null
          won?: number | null
        }
        Update: {
          data?: Json | null
          draw?: number | null
          form?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          lost?: number | null
          played?: number | null
          points?: number | null
          season_id?: number | null
          team_id?: number | null
          won?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "standings_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standings_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standings_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_away_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          lineup_expected_shots_for: number | null
          lineup_expected_shots_per90: number | null
          matches_played: number | null
          season_id: number
          team_id: number
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id: number
          team_id: number
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_away_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_away_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_away_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_coaches: {
        Row: {
          active: boolean
          coach_id: number
          end: string | null
          id: number
          last_updated: string | null
          position_id: number | null
          start: string | null
          team_external_id: number | null
          team_id: number | null
          temporary: boolean
        }
        Insert: {
          active?: boolean
          coach_id: number
          end?: string | null
          id: number
          last_updated?: string | null
          position_id?: number | null
          start?: string | null
          team_external_id?: number | null
          team_id?: number | null
          temporary?: boolean
        }
        Update: {
          active?: boolean
          coach_id?: number
          end?: string | null
          id?: number
          last_updated?: string | null
          position_id?: number | null
          start?: string | null
          team_external_id?: number | null
          team_id?: number | null
          temporary?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "team_coaches_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_coaches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_colors: {
        Row: {
          id: number
          primary_color: string | null
          secondary_color: string | null
        }
        Insert: {
          id?: number
          primary_color?: string | null
          secondary_color?: string | null
        }
        Update: {
          id?: number
          primary_color?: string | null
          secondary_color?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_colors_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_general_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          lineup_expected_shots_for: number | null
          lineup_expected_shots_per90: number | null
          matches_played: number | null
          season_id: number
          team_id: number
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id: number
          team_id: number
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_general_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_general_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_general_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_home_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          lineup_expected_shots_for: number | null
          lineup_expected_shots_per90: number | null
          matches_played: number | null
          season_id: number
          team_id: number
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id: number
          team_id: number
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          lineup_expected_shots_for?: number | null
          lineup_expected_shots_per90?: number | null
          matches_played?: number | null
          season_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_home_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_home_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_home_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last10_away_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last10_away_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_away_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_away_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last10_general_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last10_general_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_general_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_general_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last10_home_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last10_home_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_home_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last10_home_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last5_away_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last5_away_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_away_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_away_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last5_general_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last5_general_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_general_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_general_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_last5_home_stats: {
        Row: {
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_interceptions_against: number | null
          avg_interceptions_for: number | null
          avg_offsides_against: number | null
          avg_offsides_for: number | null
          avg_possession: number | null
          avg_red_cards_against: number | null
          avg_red_cards_for: number | null
          avg_saves_against: number | null
          avg_saves_for: number | null
          avg_shots_against: number | null
          avg_shots_blocked_against: number | null
          avg_shots_blocked_for: number | null
          avg_shots_for: number | null
          avg_shots_inside_against: number | null
          avg_shots_inside_for: number | null
          avg_shots_off_against: number | null
          avg_shots_off_for: number | null
          avg_shots_on_target_against: number | null
          avg_shots_on_target_for: number | null
          avg_shots_outside_against: number | null
          avg_shots_outside_for: number | null
          avg_tackles_against: number | null
          avg_tackles_for: number | null
          avg_throwins_against: number | null
          avg_throwins_for: number | null
          avg_yellow_cards_against: number | null
          avg_yellow_cards_for: number | null
          last_updated: string | null
          league_id: number
          matches_played: number | null
          season_id: number
          team_id: number
          total_matches: number | null
        }
        Insert: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id: number
          matches_played?: number | null
          season_id: number
          team_id: number
          total_matches?: number | null
        }
        Update: {
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_interceptions_against?: number | null
          avg_interceptions_for?: number | null
          avg_offsides_against?: number | null
          avg_offsides_for?: number | null
          avg_possession?: number | null
          avg_red_cards_against?: number | null
          avg_red_cards_for?: number | null
          avg_saves_against?: number | null
          avg_saves_for?: number | null
          avg_shots_against?: number | null
          avg_shots_blocked_against?: number | null
          avg_shots_blocked_for?: number | null
          avg_shots_for?: number | null
          avg_shots_inside_against?: number | null
          avg_shots_inside_for?: number | null
          avg_shots_off_against?: number | null
          avg_shots_off_for?: number | null
          avg_shots_on_target_against?: number | null
          avg_shots_on_target_for?: number | null
          avg_shots_outside_against?: number | null
          avg_shots_outside_for?: number | null
          avg_tackles_against?: number | null
          avg_tackles_for?: number | null
          avg_throwins_against?: number | null
          avg_throwins_for?: number | null
          avg_yellow_cards_against?: number | null
          avg_yellow_cards_for?: number | null
          last_updated?: string | null
          league_id?: number
          matches_played?: number | null
          season_id?: number
          team_id?: number
          total_matches?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_last5_home_stats_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_home_stats_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_last5_home_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_mapping_sofascore: {
        Row: {
          internal_team_id: number
          last_updated: string
          sofascore_team_id: number
        }
        Insert: {
          internal_team_id: number
          last_updated?: string
          sofascore_team_id: number
        }
        Update: {
          internal_team_id?: number
          last_updated?: string
          sofascore_team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_mapping_sofascore_internal_team_id_fkey"
            columns: ["internal_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_memberships: {
        Row: {
          end_date: string | null
          id: number
          last_seen_at: string
          league_id: number | null
          player_id: number
          season_id: number | null
          start_date: string
          team_id: number
        }
        Insert: {
          end_date?: string | null
          id?: number
          last_seen_at?: string
          league_id?: number | null
          player_id: number
          season_id?: number | null
          start_date?: string
          team_id: number
        }
        Update: {
          end_date?: string | null
          id?: number
          last_seen_at?: string
          league_id?: number | null
          player_id?: number
          season_id?: number | null
          start_date?: string
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_memberships_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          city: string | null
          country: number | null
          data: Json | null
          founded: number | null
          id: number
          last_updated: string | null
          league_id: number | null
          logo: string | null
          name: string
          players_loaded: boolean | null
          short_code: string | null
          venue_capacity: number | null
          venue_name: string | null
        }
        Insert: {
          city?: string | null
          country?: number | null
          data?: Json | null
          founded?: number | null
          id: number
          last_updated?: string | null
          league_id?: number | null
          logo?: string | null
          name: string
          players_loaded?: boolean | null
          short_code?: string | null
          venue_capacity?: number | null
          venue_name?: string | null
        }
        Update: {
          city?: string | null
          country?: number | null
          data?: Json | null
          founded?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          logo?: string | null
          name?: string
          players_loaded?: boolean | null
          short_code?: string | null
          venue_capacity?: number | null
          venue_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teams_country_foreign"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      type: {
        Row: {
          id: number
          last_updated: string | null
          name: string
          stat_group: string | null
        }
        Insert: {
          id: number
          last_updated?: string | null
          name: string
          stat_group?: string | null
        }
        Update: {
          id?: number
          last_updated?: string | null
          name?: string
          stat_group?: string | null
        }
        Relationships: []
      }
      value_bets: {
        Row: {
          away_team_id: number | null
          away_team_name: string | null
          confidence: number | null
          created_at: string
          fair_odds: number | null
          fixture_id: number
          home_team_id: number | null
          home_team_name: string | null
          id: number
          league_id: number | null
          line: number | null
          market: string
          match_date: string
          min_odds: number | null
          motivation: string | null
          offered_odds: number | null
          outcome: string | null
          playable: boolean
          probability: number | null
          season_id: number | null
          side: string
          side_label: string | null
          source: string | null
          stat_type: string
          suggested_stake: string | null
          target_team_id: number | null
          target_team_name: string | null
          updated_at: string
        }
        Insert: {
          away_team_id?: number | null
          away_team_name?: string | null
          confidence?: number | null
          created_at?: string
          fair_odds?: number | null
          fixture_id: number
          home_team_id?: number | null
          home_team_name?: string | null
          id?: number
          league_id?: number | null
          line?: number | null
          market?: string
          match_date: string
          min_odds?: number | null
          motivation?: string | null
          offered_odds?: number | null
          outcome?: string | null
          playable?: boolean
          probability?: number | null
          season_id?: number | null
          side: string
          side_label?: string | null
          source?: string | null
          stat_type: string
          suggested_stake?: string | null
          target_team_id?: number | null
          target_team_name?: string | null
          updated_at?: string
        }
        Update: {
          away_team_id?: number | null
          away_team_name?: string | null
          confidence?: number | null
          created_at?: string
          fair_odds?: number | null
          fixture_id?: number
          home_team_id?: number | null
          home_team_name?: string | null
          id?: number
          league_id?: number | null
          line?: number | null
          market?: string
          match_date?: string
          min_odds?: number | null
          motivation?: string | null
          offered_odds?: number | null
          outcome?: string | null
          playable?: boolean
          probability?: number | null
          season_id?: number | null
          side?: string
          side_label?: string | null
          source?: string | null
          stat_type?: string
          suggested_stake?: string | null
          target_team_id?: number | null
          target_team_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "value_bets_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "value_bets_target_team_id_fkey"
            columns: ["target_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_player_transfers_enriched: {
        Row: {
          amount: number | null
          completed: boolean | null
          data: Json | null
          date: string | null
          from_team_id: number | null
          from_team_internal_name: string | null
          from_team_mapped: boolean | null
          from_team_name: string | null
          from_team_provider_id: number | null
          id: number | null
          player_id: number | null
          provider_transfer_id: number | null
          source: string | null
          to_team_id: number | null
          to_team_internal_name: string | null
          to_team_mapped: boolean | null
          to_team_name: string | null
          to_team_provider_id: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_transfers_from_team_id_fkey"
            columns: ["from_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_transfers_to_team_id_fkey"
            columns: ["to_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_match_ai_context: { Args: { p_fixture_id: number }; Returns: Json }
      normalize_percentage: { Args: { p: number }; Returns: number }
      normalize_rating: { Args: { p: number }; Returns: number }
      recompute_team_stats_for_team: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      refresh_player_per90_stats: { Args: never; Returns: undefined }
      refresh_player_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      refresh_standings_for_fixture: {
        Args: { p_fixture_id: number; p_form_matches?: number }
        Returns: undefined
      }
      refresh_team_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      update_referee_stats_from_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      update_team_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
