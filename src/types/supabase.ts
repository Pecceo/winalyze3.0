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
      ai_backtest_betting: {
        Row: {
          bookmaker_id_at_emit: number | null
          calibrated: boolean | null
          edge_blend: number | null
          emitted_at: string | null
          ev_blend: number | null
          fixture_id: number | null
          id: number | null
          league_id: number | null
          legs: number | null
          legs_expected: number | null
          line_key: string | null
          market_key: string | null
          novig_target: number | null
          odd: number | null
          old_pick: boolean | null
          p_blend: number | null
          p_model: number | null
          p_novig: number | null
          pnl_flat: number | null
          pnl_kelly: number | null
          selection_key: string | null
          settled_at: string | null
          settlement_status: string | null
          skill_class: string | null
          stake_kelly_units: number | null
          sum_implied: number | null
          v4_pick: boolean | null
          w_model: number | null
        }
        Insert: {
          bookmaker_id_at_emit?: number | null
          calibrated?: boolean | null
          edge_blend?: number | null
          emitted_at?: string | null
          ev_blend?: number | null
          fixture_id?: number | null
          id?: number | null
          league_id?: number | null
          legs?: number | null
          legs_expected?: number | null
          line_key?: string | null
          market_key?: string | null
          novig_target?: number | null
          odd?: number | null
          old_pick?: boolean | null
          p_blend?: number | null
          p_model?: number | null
          p_novig?: number | null
          pnl_flat?: number | null
          pnl_kelly?: number | null
          selection_key?: string | null
          settled_at?: string | null
          settlement_status?: string | null
          skill_class?: string | null
          stake_kelly_units?: number | null
          sum_implied?: number | null
          v4_pick?: boolean | null
          w_model?: number | null
        }
        Update: {
          bookmaker_id_at_emit?: number | null
          calibrated?: boolean | null
          edge_blend?: number | null
          emitted_at?: string | null
          ev_blend?: number | null
          fixture_id?: number | null
          id?: number | null
          league_id?: number | null
          legs?: number | null
          legs_expected?: number | null
          line_key?: string | null
          market_key?: string | null
          novig_target?: number | null
          odd?: number | null
          old_pick?: boolean | null
          p_blend?: number | null
          p_model?: number | null
          p_novig?: number | null
          pnl_flat?: number | null
          pnl_kelly?: number | null
          selection_key?: string | null
          settled_at?: string | null
          settlement_status?: string | null
          skill_class?: string | null
          stake_kelly_units?: number | null
          sum_implied?: number | null
          v4_pick?: boolean | null
          w_model?: number | null
        }
        Relationships: []
      }
      ai_backtest_calibration: {
        Row: {
          actual_rate: number | null
          avg_p: number | null
          bucket: number | null
          gap: number | null
          market_key: string | null
          n: number | null
          p_high: number | null
          p_low: number | null
        }
        Insert: {
          actual_rate?: number | null
          avg_p?: number | null
          bucket?: number | null
          gap?: number | null
          market_key?: string | null
          n?: number | null
          p_high?: number | null
          p_low?: number | null
        }
        Update: {
          actual_rate?: number | null
          avg_p?: number | null
          bucket?: number | null
          gap?: number | null
          market_key?: string | null
          n?: number | null
          p_high?: number | null
          p_low?: number | null
        }
        Relationships: []
      }
      ai_backtest_decisions: {
        Row: {
          confidence_score: number | null
          contradiction: boolean | null
          conv_avail: number | null
          conv_count: number | null
          date: string | null
          decision_class: string | null
          emp_all_avg: number | null
          emp_away_all: number | null
          emp_away_l5: number | null
          emp_away_ven: number | null
          emp_home_all: number | null
          emp_home_l5: number | null
          emp_home_ven: number | null
          emp_l5_avg: number | null
          fixture_id: number | null
          league_id: number | null
          line: number | null
          market_key: string | null
          n_min_all: number | null
          n_min_l5: number | null
          n_min_ven: number | null
          p: number | null
          season_id: number | null
          selection_key: string | null
          skip_reason: string | null
          won: boolean | null
          yr: number | null
        }
        Insert: {
          confidence_score?: number | null
          contradiction?: boolean | null
          conv_avail?: number | null
          conv_count?: number | null
          date?: string | null
          decision_class?: string | null
          emp_all_avg?: number | null
          emp_away_all?: number | null
          emp_away_l5?: number | null
          emp_away_ven?: number | null
          emp_home_all?: number | null
          emp_home_l5?: number | null
          emp_home_ven?: number | null
          emp_l5_avg?: number | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          n_min_all?: number | null
          n_min_l5?: number | null
          n_min_ven?: number | null
          p?: number | null
          season_id?: number | null
          selection_key?: string | null
          skip_reason?: string | null
          won?: boolean | null
          yr?: number | null
        }
        Update: {
          confidence_score?: number | null
          contradiction?: boolean | null
          conv_avail?: number | null
          conv_count?: number | null
          date?: string | null
          decision_class?: string | null
          emp_all_avg?: number | null
          emp_away_all?: number | null
          emp_away_l5?: number | null
          emp_away_ven?: number | null
          emp_home_all?: number | null
          emp_home_l5?: number | null
          emp_home_ven?: number | null
          emp_l5_avg?: number | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          n_min_all?: number | null
          n_min_l5?: number | null
          n_min_ven?: number | null
          p?: number | null
          season_id?: number | null
          selection_key?: string | null
          skip_reason?: string | null
          won?: boolean | null
          yr?: number | null
        }
        Relationships: []
      }
      ai_backtest_features: {
        Row: {
          at_home: boolean | null
          fixture_id: number | null
          gen_ga: number | null
          gen_ga1h: number | null
          gen_gf: number | null
          gen_gf1h: number | null
          gen_n: number | null
          l10_ga: number | null
          l10_ga1h: number | null
          l10_gf: number | null
          l10_gf1h: number | null
          l5_ga: number | null
          l5_ga1h: number | null
          l5_gf: number | null
          l5_gf1h: number | null
          team_id: number | null
          ven_ga: number | null
          ven_ga1h: number | null
          ven_gf: number | null
          ven_gf1h: number | null
          ven_n: number | null
        }
        Insert: {
          at_home?: boolean | null
          fixture_id?: number | null
          gen_ga?: number | null
          gen_ga1h?: number | null
          gen_gf?: number | null
          gen_gf1h?: number | null
          gen_n?: number | null
          l10_ga?: number | null
          l10_ga1h?: number | null
          l10_gf?: number | null
          l10_gf1h?: number | null
          l5_ga?: number | null
          l5_ga1h?: number | null
          l5_gf?: number | null
          l5_gf1h?: number | null
          team_id?: number | null
          ven_ga?: number | null
          ven_ga1h?: number | null
          ven_gf?: number | null
          ven_gf1h?: number | null
          ven_n?: number | null
        }
        Update: {
          at_home?: boolean | null
          fixture_id?: number | null
          gen_ga?: number | null
          gen_ga1h?: number | null
          gen_gf?: number | null
          gen_gf1h?: number | null
          gen_n?: number | null
          l10_ga?: number | null
          l10_ga1h?: number | null
          l10_gf?: number | null
          l10_gf1h?: number | null
          l5_ga?: number | null
          l5_ga1h?: number | null
          l5_gf?: number | null
          l5_gf1h?: number | null
          team_id?: number | null
          ven_ga?: number | null
          ven_ga1h?: number | null
          ven_gf?: number | null
          ven_gf1h?: number | null
          ven_n?: number | null
        }
        Relationships: []
      }
      ai_backtest_lambdas: {
        Row: {
          a_gen_n: number | null
          a_ven_n: number | null
          date: string | null
          fixture_id: number | null
          h_gen_n: number | null
          h_ven_n: number | null
          ht_away: number | null
          ht_home: number | null
          lambda_away: number | null
          lambda_away_1h: number | null
          lambda_home: number | null
          lambda_home_1h: number | null
          league_id: number | null
          lg_avg: number | null
          lg_avg1h: number | null
          lg_n: number | null
          score_away: number | null
          score_home: number | null
          season_id: number | null
          yr: number | null
        }
        Insert: {
          a_gen_n?: number | null
          a_ven_n?: number | null
          date?: string | null
          fixture_id?: number | null
          h_gen_n?: number | null
          h_ven_n?: number | null
          ht_away?: number | null
          ht_home?: number | null
          lambda_away?: number | null
          lambda_away_1h?: number | null
          lambda_home?: number | null
          lambda_home_1h?: number | null
          league_id?: number | null
          lg_avg?: number | null
          lg_avg1h?: number | null
          lg_n?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          yr?: number | null
        }
        Update: {
          a_gen_n?: number | null
          a_ven_n?: number | null
          date?: string | null
          fixture_id?: number | null
          h_gen_n?: number | null
          h_ven_n?: number | null
          ht_away?: number | null
          ht_home?: number | null
          lambda_away?: number | null
          lambda_away_1h?: number | null
          lambda_home?: number | null
          lambda_home_1h?: number | null
          league_id?: number | null
          lg_avg?: number | null
          lg_avg1h?: number | null
          lg_n?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          yr?: number | null
        }
        Relationships: []
      }
      ai_backtest_league_avg: {
        Row: {
          fixture_id: number | null
          lg_avg: number | null
          lg_avg1h: number | null
          lg_n: number | null
        }
        Insert: {
          fixture_id?: number | null
          lg_avg?: number | null
          lg_avg1h?: number | null
          lg_n?: number | null
        }
        Update: {
          fixture_id?: number | null
          lg_avg?: number | null
          lg_avg1h?: number | null
          lg_n?: number | null
        }
        Relationships: []
      }
      ai_backtest_predictions: {
        Row: {
          date: string | null
          fixture_id: number | null
          league_id: number | null
          line: number | null
          market_key: string | null
          p: number | null
          season_id: number | null
          selection_key: string | null
          won: boolean | null
          yr: number | null
        }
        Insert: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_id?: number | null
          selection_key?: string | null
          won?: boolean | null
          yr?: number | null
        }
        Update: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_id?: number | null
          selection_key?: string | null
          won?: boolean | null
          yr?: number | null
        }
        Relationships: []
      }
      ai_backtest_probs_1h: {
        Row: {
          fixture_id: number | null
          p_away_1h: number | null
          p_draw_1h: number | null
          p_home_1h: number | null
          p_o05_1h: number | null
          p_o15_1h: number | null
        }
        Insert: {
          fixture_id?: number | null
          p_away_1h?: number | null
          p_draw_1h?: number | null
          p_home_1h?: number | null
          p_o05_1h?: number | null
          p_o15_1h?: number | null
        }
        Update: {
          fixture_id?: number | null
          p_away_1h?: number | null
          p_draw_1h?: number | null
          p_home_1h?: number | null
          p_o05_1h?: number | null
          p_o15_1h?: number | null
        }
        Relationships: []
      }
      ai_backtest_probs_ft: {
        Row: {
          fixture_id: number | null
          p_away: number | null
          p_btts: number | null
          p_draw: number | null
          p_home: number | null
          p_o15: number | null
          p_o25: number | null
          p_o35: number | null
        }
        Insert: {
          fixture_id?: number | null
          p_away?: number | null
          p_btts?: number | null
          p_draw?: number | null
          p_home?: number | null
          p_o15?: number | null
          p_o25?: number | null
          p_o35?: number | null
        }
        Update: {
          fixture_id?: number | null
          p_away?: number | null
          p_btts?: number | null
          p_draw?: number | null
          p_home?: number | null
          p_o15?: number | null
          p_o25?: number | null
          p_o35?: number | null
        }
        Relationships: []
      }
      ai_backtest_report: {
        Row: {
          avg_p: number | null
          brier: number | null
          created_at: string | null
          dim_value: string
          dimension: string
          extra: Json | null
          market_key: string | null
          mode: string
          n: number | null
          pushes: number | null
          win_rate: number | null
          wins: number | null
        }
        Insert: {
          avg_p?: number | null
          brier?: number | null
          created_at?: string | null
          dim_value: string
          dimension: string
          extra?: Json | null
          market_key?: string | null
          mode: string
          n?: number | null
          pushes?: number | null
          win_rate?: number | null
          wins?: number | null
        }
        Update: {
          avg_p?: number | null
          brier?: number | null
          created_at?: string | null
          dim_value?: string
          dimension?: string
          extra?: Json | null
          market_key?: string | null
          mode?: string
          n?: number | null
          pushes?: number | null
          win_rate?: number | null
          wins?: number | null
        }
        Relationships: []
      }
      ai_backtest_signals: {
        Row: {
          at_home: boolean | null
          btts_all: number | null
          btts_l5: number | null
          btts_ven: number | null
          date: string | null
          draw_all: number | null
          draw_l5: number | null
          draw_ven: number | null
          draw1h_all: number | null
          fixture_id: number | null
          league_id: number | null
          n_all: number | null
          n_l5: number | null
          n_ven: number | null
          n1h_all: number | null
          o05h_all: number | null
          o15_all: number | null
          o15_l5: number | null
          o15_ven: number | null
          o15h_all: number | null
          o25_all: number | null
          o25_l5: number | null
          o25_ven: number | null
          o35_all: number | null
          o35_l5: number | null
          o35_ven: number | null
          season_id: number | null
          team_id: number | null
          win_all: number | null
          win_l5: number | null
          win_ven: number | null
          win1h_all: number | null
        }
        Insert: {
          at_home?: boolean | null
          btts_all?: number | null
          btts_l5?: number | null
          btts_ven?: number | null
          date?: string | null
          draw_all?: number | null
          draw_l5?: number | null
          draw_ven?: number | null
          draw1h_all?: number | null
          fixture_id?: number | null
          league_id?: number | null
          n_all?: number | null
          n_l5?: number | null
          n_ven?: number | null
          n1h_all?: number | null
          o05h_all?: number | null
          o15_all?: number | null
          o15_l5?: number | null
          o15_ven?: number | null
          o15h_all?: number | null
          o25_all?: number | null
          o25_l5?: number | null
          o25_ven?: number | null
          o35_all?: number | null
          o35_l5?: number | null
          o35_ven?: number | null
          season_id?: number | null
          team_id?: number | null
          win_all?: number | null
          win_l5?: number | null
          win_ven?: number | null
          win1h_all?: number | null
        }
        Update: {
          at_home?: boolean | null
          btts_all?: number | null
          btts_l5?: number | null
          btts_ven?: number | null
          date?: string | null
          draw_all?: number | null
          draw_l5?: number | null
          draw_ven?: number | null
          draw1h_all?: number | null
          fixture_id?: number | null
          league_id?: number | null
          n_all?: number | null
          n_l5?: number | null
          n_ven?: number | null
          n1h_all?: number | null
          o05h_all?: number | null
          o15_all?: number | null
          o15_l5?: number | null
          o15_ven?: number | null
          o15h_all?: number | null
          o25_all?: number | null
          o25_l5?: number | null
          o25_ven?: number | null
          o35_all?: number | null
          o35_l5?: number | null
          o35_ven?: number | null
          season_id?: number | null
          team_id?: number | null
          win_all?: number | null
          win_l5?: number | null
          win_ven?: number | null
          win1h_all?: number | null
        }
        Relationships: []
      }
      ai_backtest_team_matches: {
        Row: {
          at_home: boolean | null
          date: string | null
          fixture_id: number | null
          ga: number | null
          ga1h: number | null
          gf: number | null
          gf1h: number | null
          league_id: number | null
          season_id: number | null
          team_id: number | null
        }
        Insert: {
          at_home?: boolean | null
          date?: string | null
          fixture_id?: number | null
          ga?: number | null
          ga1h?: number | null
          gf?: number | null
          gf1h?: number | null
          league_id?: number | null
          season_id?: number | null
          team_id?: number | null
        }
        Update: {
          at_home?: boolean | null
          date?: string | null
          fixture_id?: number | null
          ga?: number | null
          ga1h?: number | null
          gf?: number | null
          gf1h?: number | null
          league_id?: number | null
          season_id?: number | null
          team_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_bets: {
        Row: {
          emitted_at: string | null
          fixture_id: number | null
          league_id: number | null
          line_key: string | null
          market_key: string | null
          odd: number | null
          p_model: number | null
          p_novig: number | null
          selection_key: string | null
          settlement_status: string | null
          variant: string | null
        }
        Insert: {
          emitted_at?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line_key?: string | null
          market_key?: string | null
          odd?: number | null
          p_model?: number | null
          p_novig?: number | null
          selection_key?: string | null
          settlement_status?: string | null
          variant?: string | null
        }
        Update: {
          emitted_at?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line_key?: string | null
          market_key?: string | null
          odd?: number | null
          p_model?: number | null
          p_novig?: number | null
          selection_key?: string | null
          settlement_status?: string | null
          variant?: string | null
        }
        Relationships: []
      }
      ai_bt2_core: {
        Row: {
          a_bca: number | null
          a_bcf: number | null
          a_bcn: number | null
          a_caa: number | null
          a_caa10: number | null
          a_caa5: number | null
          a_caav: number | null
          a_caf: number | null
          a_caf10: number | null
          a_caf5: number | null
          a_cafv: number | null
          a_coa: number | null
          a_coa10: number | null
          a_coa5: number | null
          a_coav: number | null
          a_cof: number | null
          a_cof10: number | null
          a_cof5: number | null
          a_cofv: number | null
          a_daa: number | null
          a_daf: number | null
          a_foa: number | null
          a_fof: number | null
          a_ga: number | null
          a_ga10: number | null
          a_ga1h: number | null
          a_ga1h10: number | null
          a_ga1h5: number | null
          a_ga1hv: number | null
          a_ga5: number | null
          a_gav: number | null
          a_gf: number | null
          a_gf10: number | null
          a_gf1h: number | null
          a_gf1h10: number | null
          a_gf1h5: number | null
          a_gf1hv: number | null
          a_gf5: number | null
          a_gfv: number | null
          a_insa: number | null
          a_insf: number | null
          a_n: number | null
          a_nbelow: number | null
          a_nopp: number | null
          a_nv: number | null
          a_pf_n: number | null
          a_pf_sga: number | null
          a_pf_tga: number | null
          a_pts: number | null
          a_rest: number | null
          a_rga: number | null
          a_rga1h: number | null
          a_rgf: number | null
          a_rgf1h: number | null
          a_sha: number | null
          a_shf: number | null
          a_sota: number | null
          a_sotav: number | null
          a_sotf: number | null
          a_sotfv: number | null
          att_a_raw: number | null
          att_a1h_raw: number | null
          att_h_raw: number | null
          att_h1h_raw: number | null
          avail_a: number | null
          avail_h: number | null
          away_elo: number | null
          cards_total: number | null
          conv_bc: number | null
          conv_si: number | null
          conv_sot: number | null
          corners_total: number | null
          date: string | null
          dead_mult: number | null
          def_a_raw: number | null
          def_a1h_raw: number | null
          def_h_raw: number | null
          def_h1h_raw: number | null
          eatt_a: number | null
          eatt_h: number | null
          edef_a: number | null
          edef_h: number | null
          elo_shift: number | null
          fat_a: number | null
          fat_h: number | null
          fixture_id: number | null
          h_bca: number | null
          h_bcf: number | null
          h_bcn: number | null
          h_caa: number | null
          h_caa10: number | null
          h_caa5: number | null
          h_caav: number | null
          h_caf: number | null
          h_caf10: number | null
          h_caf5: number | null
          h_cafv: number | null
          h_coa: number | null
          h_coa10: number | null
          h_coa5: number | null
          h_coav: number | null
          h_cof: number | null
          h_cof10: number | null
          h_cof5: number | null
          h_cofv: number | null
          h_daa: number | null
          h_daf: number | null
          h_foa: number | null
          h_fof: number | null
          h_ga: number | null
          h_ga10: number | null
          h_ga1h: number | null
          h_ga1h10: number | null
          h_ga1h5: number | null
          h_ga1hv: number | null
          h_ga5: number | null
          h_gav: number | null
          h_gf: number | null
          h_gf10: number | null
          h_gf1h: number | null
          h_gf1h10: number | null
          h_gf1h5: number | null
          h_gf1hv: number | null
          h_gf5: number | null
          h_gfv: number | null
          h_insa: number | null
          h_insf: number | null
          h_n: number | null
          h_nbelow: number | null
          h_nopp: number | null
          h_nv: number | null
          h_pf_n: number | null
          h_pf_sga: number | null
          h_pf_tga: number | null
          h_pts: number | null
          h_rest: number | null
          h_rga: number | null
          h_rga1h: number | null
          h_rgf: number | null
          h_rgf1h: number | null
          h_sha: number | null
          h_shf: number | null
          h_sota: number | null
          h_sotav: number | null
          h_sotf: number | null
          h_sotfv: number | null
          home_elo: number | null
          ht_away: number | null
          ht_home: number | null
          lam_adv_a: number | null
          lam_adv_h: number | null
          lam_g_a: number | null
          lam_g_h: number | null
          lam1h_a: number | null
          lam1h_h: number | null
          league_id: number | null
          lg_bc_pt: number | null
          lg_cards_match: number | null
          lg_corners_match: number | null
          lg_fouls_match: number | null
          lg_gpt: number | null
          lg_gpt1h: number | null
          lg_inside_pt: number | null
          lg_n: number | null
          lg_shots_pt: number | null
          lg_sot_pt: number | null
          lginside: number | null
          lgshots: number | null
          lgsot: number | null
          lgv: number | null
          lgv1h: number | null
          pace_mult: number | null
          q_a_against: number | null
          q_a_for: number | null
          q_h_against: number | null
          q_h_for: number | null
          ref_cards: number | null
          ref_fouls: number | null
          ref_n: number | null
          rins_a_att: number | null
          rins_a_def: number | null
          rins_h_att: number | null
          rins_h_def: number | null
          rsot_a_att: number | null
          rsot_a_def: number | null
          rsot_h_att: number | null
          rsot_h_def: number | null
          score_away: number | null
          score_home: number | null
          season_id: number | null
          season_label: string | null
          stab_a: number | null
          stab_h: number | null
          stab_w: number | null
          t3_a: number | null
          t3_h: number | null
          tilt: number | null
          wn_a: number | null
          wn_h: number | null
        }
        Insert: {
          a_bca?: number | null
          a_bcf?: number | null
          a_bcn?: number | null
          a_caa?: number | null
          a_caa10?: number | null
          a_caa5?: number | null
          a_caav?: number | null
          a_caf?: number | null
          a_caf10?: number | null
          a_caf5?: number | null
          a_cafv?: number | null
          a_coa?: number | null
          a_coa10?: number | null
          a_coa5?: number | null
          a_coav?: number | null
          a_cof?: number | null
          a_cof10?: number | null
          a_cof5?: number | null
          a_cofv?: number | null
          a_daa?: number | null
          a_daf?: number | null
          a_foa?: number | null
          a_fof?: number | null
          a_ga?: number | null
          a_ga10?: number | null
          a_ga1h?: number | null
          a_ga1h10?: number | null
          a_ga1h5?: number | null
          a_ga1hv?: number | null
          a_ga5?: number | null
          a_gav?: number | null
          a_gf?: number | null
          a_gf10?: number | null
          a_gf1h?: number | null
          a_gf1h10?: number | null
          a_gf1h5?: number | null
          a_gf1hv?: number | null
          a_gf5?: number | null
          a_gfv?: number | null
          a_insa?: number | null
          a_insf?: number | null
          a_n?: number | null
          a_nbelow?: number | null
          a_nopp?: number | null
          a_nv?: number | null
          a_pf_n?: number | null
          a_pf_sga?: number | null
          a_pf_tga?: number | null
          a_pts?: number | null
          a_rest?: number | null
          a_rga?: number | null
          a_rga1h?: number | null
          a_rgf?: number | null
          a_rgf1h?: number | null
          a_sha?: number | null
          a_shf?: number | null
          a_sota?: number | null
          a_sotav?: number | null
          a_sotf?: number | null
          a_sotfv?: number | null
          att_a_raw?: number | null
          att_a1h_raw?: number | null
          att_h_raw?: number | null
          att_h1h_raw?: number | null
          avail_a?: number | null
          avail_h?: number | null
          away_elo?: number | null
          cards_total?: number | null
          conv_bc?: number | null
          conv_si?: number | null
          conv_sot?: number | null
          corners_total?: number | null
          date?: string | null
          dead_mult?: number | null
          def_a_raw?: number | null
          def_a1h_raw?: number | null
          def_h_raw?: number | null
          def_h1h_raw?: number | null
          eatt_a?: number | null
          eatt_h?: number | null
          edef_a?: number | null
          edef_h?: number | null
          elo_shift?: number | null
          fat_a?: number | null
          fat_h?: number | null
          fixture_id?: number | null
          h_bca?: number | null
          h_bcf?: number | null
          h_bcn?: number | null
          h_caa?: number | null
          h_caa10?: number | null
          h_caa5?: number | null
          h_caav?: number | null
          h_caf?: number | null
          h_caf10?: number | null
          h_caf5?: number | null
          h_cafv?: number | null
          h_coa?: number | null
          h_coa10?: number | null
          h_coa5?: number | null
          h_coav?: number | null
          h_cof?: number | null
          h_cof10?: number | null
          h_cof5?: number | null
          h_cofv?: number | null
          h_daa?: number | null
          h_daf?: number | null
          h_foa?: number | null
          h_fof?: number | null
          h_ga?: number | null
          h_ga10?: number | null
          h_ga1h?: number | null
          h_ga1h10?: number | null
          h_ga1h5?: number | null
          h_ga1hv?: number | null
          h_ga5?: number | null
          h_gav?: number | null
          h_gf?: number | null
          h_gf10?: number | null
          h_gf1h?: number | null
          h_gf1h10?: number | null
          h_gf1h5?: number | null
          h_gf1hv?: number | null
          h_gf5?: number | null
          h_gfv?: number | null
          h_insa?: number | null
          h_insf?: number | null
          h_n?: number | null
          h_nbelow?: number | null
          h_nopp?: number | null
          h_nv?: number | null
          h_pf_n?: number | null
          h_pf_sga?: number | null
          h_pf_tga?: number | null
          h_pts?: number | null
          h_rest?: number | null
          h_rga?: number | null
          h_rga1h?: number | null
          h_rgf?: number | null
          h_rgf1h?: number | null
          h_sha?: number | null
          h_shf?: number | null
          h_sota?: number | null
          h_sotav?: number | null
          h_sotf?: number | null
          h_sotfv?: number | null
          home_elo?: number | null
          ht_away?: number | null
          ht_home?: number | null
          lam_adv_a?: number | null
          lam_adv_h?: number | null
          lam_g_a?: number | null
          lam_g_h?: number | null
          lam1h_a?: number | null
          lam1h_h?: number | null
          league_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
          lginside?: number | null
          lgshots?: number | null
          lgsot?: number | null
          lgv?: number | null
          lgv1h?: number | null
          pace_mult?: number | null
          q_a_against?: number | null
          q_a_for?: number | null
          q_h_against?: number | null
          q_h_for?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          rins_a_att?: number | null
          rins_a_def?: number | null
          rins_h_att?: number | null
          rins_h_def?: number | null
          rsot_a_att?: number | null
          rsot_a_def?: number | null
          rsot_h_att?: number | null
          rsot_h_def?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          season_label?: string | null
          stab_a?: number | null
          stab_h?: number | null
          stab_w?: number | null
          t3_a?: number | null
          t3_h?: number | null
          tilt?: number | null
          wn_a?: number | null
          wn_h?: number | null
        }
        Update: {
          a_bca?: number | null
          a_bcf?: number | null
          a_bcn?: number | null
          a_caa?: number | null
          a_caa10?: number | null
          a_caa5?: number | null
          a_caav?: number | null
          a_caf?: number | null
          a_caf10?: number | null
          a_caf5?: number | null
          a_cafv?: number | null
          a_coa?: number | null
          a_coa10?: number | null
          a_coa5?: number | null
          a_coav?: number | null
          a_cof?: number | null
          a_cof10?: number | null
          a_cof5?: number | null
          a_cofv?: number | null
          a_daa?: number | null
          a_daf?: number | null
          a_foa?: number | null
          a_fof?: number | null
          a_ga?: number | null
          a_ga10?: number | null
          a_ga1h?: number | null
          a_ga1h10?: number | null
          a_ga1h5?: number | null
          a_ga1hv?: number | null
          a_ga5?: number | null
          a_gav?: number | null
          a_gf?: number | null
          a_gf10?: number | null
          a_gf1h?: number | null
          a_gf1h10?: number | null
          a_gf1h5?: number | null
          a_gf1hv?: number | null
          a_gf5?: number | null
          a_gfv?: number | null
          a_insa?: number | null
          a_insf?: number | null
          a_n?: number | null
          a_nbelow?: number | null
          a_nopp?: number | null
          a_nv?: number | null
          a_pf_n?: number | null
          a_pf_sga?: number | null
          a_pf_tga?: number | null
          a_pts?: number | null
          a_rest?: number | null
          a_rga?: number | null
          a_rga1h?: number | null
          a_rgf?: number | null
          a_rgf1h?: number | null
          a_sha?: number | null
          a_shf?: number | null
          a_sota?: number | null
          a_sotav?: number | null
          a_sotf?: number | null
          a_sotfv?: number | null
          att_a_raw?: number | null
          att_a1h_raw?: number | null
          att_h_raw?: number | null
          att_h1h_raw?: number | null
          avail_a?: number | null
          avail_h?: number | null
          away_elo?: number | null
          cards_total?: number | null
          conv_bc?: number | null
          conv_si?: number | null
          conv_sot?: number | null
          corners_total?: number | null
          date?: string | null
          dead_mult?: number | null
          def_a_raw?: number | null
          def_a1h_raw?: number | null
          def_h_raw?: number | null
          def_h1h_raw?: number | null
          eatt_a?: number | null
          eatt_h?: number | null
          edef_a?: number | null
          edef_h?: number | null
          elo_shift?: number | null
          fat_a?: number | null
          fat_h?: number | null
          fixture_id?: number | null
          h_bca?: number | null
          h_bcf?: number | null
          h_bcn?: number | null
          h_caa?: number | null
          h_caa10?: number | null
          h_caa5?: number | null
          h_caav?: number | null
          h_caf?: number | null
          h_caf10?: number | null
          h_caf5?: number | null
          h_cafv?: number | null
          h_coa?: number | null
          h_coa10?: number | null
          h_coa5?: number | null
          h_coav?: number | null
          h_cof?: number | null
          h_cof10?: number | null
          h_cof5?: number | null
          h_cofv?: number | null
          h_daa?: number | null
          h_daf?: number | null
          h_foa?: number | null
          h_fof?: number | null
          h_ga?: number | null
          h_ga10?: number | null
          h_ga1h?: number | null
          h_ga1h10?: number | null
          h_ga1h5?: number | null
          h_ga1hv?: number | null
          h_ga5?: number | null
          h_gav?: number | null
          h_gf?: number | null
          h_gf10?: number | null
          h_gf1h?: number | null
          h_gf1h10?: number | null
          h_gf1h5?: number | null
          h_gf1hv?: number | null
          h_gf5?: number | null
          h_gfv?: number | null
          h_insa?: number | null
          h_insf?: number | null
          h_n?: number | null
          h_nbelow?: number | null
          h_nopp?: number | null
          h_nv?: number | null
          h_pf_n?: number | null
          h_pf_sga?: number | null
          h_pf_tga?: number | null
          h_pts?: number | null
          h_rest?: number | null
          h_rga?: number | null
          h_rga1h?: number | null
          h_rgf?: number | null
          h_rgf1h?: number | null
          h_sha?: number | null
          h_shf?: number | null
          h_sota?: number | null
          h_sotav?: number | null
          h_sotf?: number | null
          h_sotfv?: number | null
          home_elo?: number | null
          ht_away?: number | null
          ht_home?: number | null
          lam_adv_a?: number | null
          lam_adv_h?: number | null
          lam_g_a?: number | null
          lam_g_h?: number | null
          lam1h_a?: number | null
          lam1h_h?: number | null
          league_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
          lginside?: number | null
          lgshots?: number | null
          lgsot?: number | null
          lgv?: number | null
          lgv1h?: number | null
          pace_mult?: number | null
          q_a_against?: number | null
          q_a_for?: number | null
          q_h_against?: number | null
          q_h_for?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          rins_a_att?: number | null
          rins_a_def?: number | null
          rins_h_att?: number | null
          rins_h_def?: number | null
          rsot_a_att?: number | null
          rsot_a_def?: number | null
          rsot_h_att?: number | null
          rsot_h_def?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          season_label?: string | null
          stab_a?: number | null
          stab_h?: number | null
          stab_w?: number | null
          t3_a?: number | null
          t3_h?: number | null
          tilt?: number | null
          wn_a?: number | null
          wn_h?: number | null
        }
        Relationships: []
      }
      ai_bt2_ctx: {
        Row: {
          a_bca: number | null
          a_bcf: number | null
          a_bcn: number | null
          a_caa: number | null
          a_caa10: number | null
          a_caa5: number | null
          a_caav: number | null
          a_caf: number | null
          a_caf10: number | null
          a_caf5: number | null
          a_cafv: number | null
          a_coa: number | null
          a_coa10: number | null
          a_coa5: number | null
          a_coav: number | null
          a_cof: number | null
          a_cof10: number | null
          a_cof5: number | null
          a_cofv: number | null
          a_daa: number | null
          a_daf: number | null
          a_foa: number | null
          a_fof: number | null
          a_ga: number | null
          a_ga10: number | null
          a_ga1h: number | null
          a_ga1h10: number | null
          a_ga1h5: number | null
          a_ga1hv: number | null
          a_ga5: number | null
          a_gav: number | null
          a_gf: number | null
          a_gf10: number | null
          a_gf1h: number | null
          a_gf1h10: number | null
          a_gf1h5: number | null
          a_gf1hv: number | null
          a_gf5: number | null
          a_gfv: number | null
          a_insa: number | null
          a_insf: number | null
          a_n: number | null
          a_nbelow: number | null
          a_nopp: number | null
          a_nv: number | null
          a_pf_n: number | null
          a_pf_sga: number | null
          a_pf_tga: number | null
          a_pts: number | null
          a_rest: number | null
          a_sha: number | null
          a_shf: number | null
          a_sota: number | null
          a_sotav: number | null
          a_sotf: number | null
          a_sotfv: number | null
          away_elo: number | null
          cards_total: number | null
          corners_total: number | null
          date: string | null
          fixture_id: number | null
          h_bca: number | null
          h_bcf: number | null
          h_bcn: number | null
          h_caa: number | null
          h_caa10: number | null
          h_caa5: number | null
          h_caav: number | null
          h_caf: number | null
          h_caf10: number | null
          h_caf5: number | null
          h_cafv: number | null
          h_coa: number | null
          h_coa10: number | null
          h_coa5: number | null
          h_coav: number | null
          h_cof: number | null
          h_cof10: number | null
          h_cof5: number | null
          h_cofv: number | null
          h_daa: number | null
          h_daf: number | null
          h_foa: number | null
          h_fof: number | null
          h_ga: number | null
          h_ga10: number | null
          h_ga1h: number | null
          h_ga1h10: number | null
          h_ga1h5: number | null
          h_ga1hv: number | null
          h_ga5: number | null
          h_gav: number | null
          h_gf: number | null
          h_gf10: number | null
          h_gf1h: number | null
          h_gf1h10: number | null
          h_gf1h5: number | null
          h_gf1hv: number | null
          h_gf5: number | null
          h_gfv: number | null
          h_insa: number | null
          h_insf: number | null
          h_n: number | null
          h_nbelow: number | null
          h_nopp: number | null
          h_nv: number | null
          h_pf_n: number | null
          h_pf_sga: number | null
          h_pf_tga: number | null
          h_pts: number | null
          h_rest: number | null
          h_sha: number | null
          h_shf: number | null
          h_sota: number | null
          h_sotav: number | null
          h_sotf: number | null
          h_sotfv: number | null
          home_elo: number | null
          ht_away: number | null
          ht_home: number | null
          league_id: number | null
          lg_bc_pt: number | null
          lg_cards_match: number | null
          lg_corners_match: number | null
          lg_fouls_match: number | null
          lg_gpt: number | null
          lg_gpt1h: number | null
          lg_inside_pt: number | null
          lg_n: number | null
          lg_shots_pt: number | null
          lg_sot_pt: number | null
          ref_cards: number | null
          ref_fouls: number | null
          ref_n: number | null
          score_away: number | null
          score_home: number | null
          season_id: number | null
          season_label: string | null
        }
        Insert: {
          a_bca?: number | null
          a_bcf?: number | null
          a_bcn?: number | null
          a_caa?: number | null
          a_caa10?: number | null
          a_caa5?: number | null
          a_caav?: number | null
          a_caf?: number | null
          a_caf10?: number | null
          a_caf5?: number | null
          a_cafv?: number | null
          a_coa?: number | null
          a_coa10?: number | null
          a_coa5?: number | null
          a_coav?: number | null
          a_cof?: number | null
          a_cof10?: number | null
          a_cof5?: number | null
          a_cofv?: number | null
          a_daa?: number | null
          a_daf?: number | null
          a_foa?: number | null
          a_fof?: number | null
          a_ga?: number | null
          a_ga10?: number | null
          a_ga1h?: number | null
          a_ga1h10?: number | null
          a_ga1h5?: number | null
          a_ga1hv?: number | null
          a_ga5?: number | null
          a_gav?: number | null
          a_gf?: number | null
          a_gf10?: number | null
          a_gf1h?: number | null
          a_gf1h10?: number | null
          a_gf1h5?: number | null
          a_gf1hv?: number | null
          a_gf5?: number | null
          a_gfv?: number | null
          a_insa?: number | null
          a_insf?: number | null
          a_n?: number | null
          a_nbelow?: number | null
          a_nopp?: number | null
          a_nv?: number | null
          a_pf_n?: number | null
          a_pf_sga?: number | null
          a_pf_tga?: number | null
          a_pts?: number | null
          a_rest?: number | null
          a_sha?: number | null
          a_shf?: number | null
          a_sota?: number | null
          a_sotav?: number | null
          a_sotf?: number | null
          a_sotfv?: number | null
          away_elo?: number | null
          cards_total?: number | null
          corners_total?: number | null
          date?: string | null
          fixture_id?: number | null
          h_bca?: number | null
          h_bcf?: number | null
          h_bcn?: number | null
          h_caa?: number | null
          h_caa10?: number | null
          h_caa5?: number | null
          h_caav?: number | null
          h_caf?: number | null
          h_caf10?: number | null
          h_caf5?: number | null
          h_cafv?: number | null
          h_coa?: number | null
          h_coa10?: number | null
          h_coa5?: number | null
          h_coav?: number | null
          h_cof?: number | null
          h_cof10?: number | null
          h_cof5?: number | null
          h_cofv?: number | null
          h_daa?: number | null
          h_daf?: number | null
          h_foa?: number | null
          h_fof?: number | null
          h_ga?: number | null
          h_ga10?: number | null
          h_ga1h?: number | null
          h_ga1h10?: number | null
          h_ga1h5?: number | null
          h_ga1hv?: number | null
          h_ga5?: number | null
          h_gav?: number | null
          h_gf?: number | null
          h_gf10?: number | null
          h_gf1h?: number | null
          h_gf1h10?: number | null
          h_gf1h5?: number | null
          h_gf1hv?: number | null
          h_gf5?: number | null
          h_gfv?: number | null
          h_insa?: number | null
          h_insf?: number | null
          h_n?: number | null
          h_nbelow?: number | null
          h_nopp?: number | null
          h_nv?: number | null
          h_pf_n?: number | null
          h_pf_sga?: number | null
          h_pf_tga?: number | null
          h_pts?: number | null
          h_rest?: number | null
          h_sha?: number | null
          h_shf?: number | null
          h_sota?: number | null
          h_sotav?: number | null
          h_sotf?: number | null
          h_sotfv?: number | null
          home_elo?: number | null
          ht_away?: number | null
          ht_home?: number | null
          league_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          season_label?: string | null
        }
        Update: {
          a_bca?: number | null
          a_bcf?: number | null
          a_bcn?: number | null
          a_caa?: number | null
          a_caa10?: number | null
          a_caa5?: number | null
          a_caav?: number | null
          a_caf?: number | null
          a_caf10?: number | null
          a_caf5?: number | null
          a_cafv?: number | null
          a_coa?: number | null
          a_coa10?: number | null
          a_coa5?: number | null
          a_coav?: number | null
          a_cof?: number | null
          a_cof10?: number | null
          a_cof5?: number | null
          a_cofv?: number | null
          a_daa?: number | null
          a_daf?: number | null
          a_foa?: number | null
          a_fof?: number | null
          a_ga?: number | null
          a_ga10?: number | null
          a_ga1h?: number | null
          a_ga1h10?: number | null
          a_ga1h5?: number | null
          a_ga1hv?: number | null
          a_ga5?: number | null
          a_gav?: number | null
          a_gf?: number | null
          a_gf10?: number | null
          a_gf1h?: number | null
          a_gf1h10?: number | null
          a_gf1h5?: number | null
          a_gf1hv?: number | null
          a_gf5?: number | null
          a_gfv?: number | null
          a_insa?: number | null
          a_insf?: number | null
          a_n?: number | null
          a_nbelow?: number | null
          a_nopp?: number | null
          a_nv?: number | null
          a_pf_n?: number | null
          a_pf_sga?: number | null
          a_pf_tga?: number | null
          a_pts?: number | null
          a_rest?: number | null
          a_sha?: number | null
          a_shf?: number | null
          a_sota?: number | null
          a_sotav?: number | null
          a_sotf?: number | null
          a_sotfv?: number | null
          away_elo?: number | null
          cards_total?: number | null
          corners_total?: number | null
          date?: string | null
          fixture_id?: number | null
          h_bca?: number | null
          h_bcf?: number | null
          h_bcn?: number | null
          h_caa?: number | null
          h_caa10?: number | null
          h_caa5?: number | null
          h_caav?: number | null
          h_caf?: number | null
          h_caf10?: number | null
          h_caf5?: number | null
          h_cafv?: number | null
          h_coa?: number | null
          h_coa10?: number | null
          h_coa5?: number | null
          h_coav?: number | null
          h_cof?: number | null
          h_cof10?: number | null
          h_cof5?: number | null
          h_cofv?: number | null
          h_daa?: number | null
          h_daf?: number | null
          h_foa?: number | null
          h_fof?: number | null
          h_ga?: number | null
          h_ga10?: number | null
          h_ga1h?: number | null
          h_ga1h10?: number | null
          h_ga1h5?: number | null
          h_ga1hv?: number | null
          h_ga5?: number | null
          h_gav?: number | null
          h_gf?: number | null
          h_gf10?: number | null
          h_gf1h?: number | null
          h_gf1h10?: number | null
          h_gf1h5?: number | null
          h_gf1hv?: number | null
          h_gf5?: number | null
          h_gfv?: number | null
          h_insa?: number | null
          h_insf?: number | null
          h_n?: number | null
          h_nbelow?: number | null
          h_nopp?: number | null
          h_nv?: number | null
          h_pf_n?: number | null
          h_pf_sga?: number | null
          h_pf_tga?: number | null
          h_pts?: number | null
          h_rest?: number | null
          h_sha?: number | null
          h_shf?: number | null
          h_sota?: number | null
          h_sotav?: number | null
          h_sotf?: number | null
          h_sotfv?: number | null
          home_elo?: number | null
          ht_away?: number | null
          ht_home?: number | null
          league_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          season_label?: string | null
        }
        Relationships: []
      }
      ai_bt2_elo: {
        Row: {
          away_elo: number | null
          away_games: number | null
          fixture_id: number
          home_elo: number | null
          home_games: number | null
        }
        Insert: {
          away_elo?: number | null
          away_games?: number | null
          fixture_id: number
          home_elo?: number | null
          home_games?: number | null
        }
        Update: {
          away_elo?: number | null
          away_games?: number | null
          fixture_id?: number
          home_elo?: number | null
          home_games?: number | null
        }
        Relationships: []
      }
      ai_bt2_feat: {
        Row: {
          act_cards_a: number | null
          act_cards_f: number | null
          act_corners_a: number | null
          act_corners_f: number | null
          act_ga: number | null
          act_ga1h: number | null
          act_gf: number | null
          act_gf1h: number | null
          at_home: boolean | null
          bc_a_all: number | null
          bc_f_all: number | null
          bc_n_all: number | null
          cards_a_all: number | null
          cards_a_l10: number | null
          cards_a_l5: number | null
          cards_a_ven: number | null
          cards_f_all: number | null
          cards_f_l10: number | null
          cards_f_l5: number | null
          cards_f_ven: number | null
          corners_a_all: number | null
          corners_a_l10: number | null
          corners_a_l5: number | null
          corners_a_ven: number | null
          corners_f_all: number | null
          corners_f_l10: number | null
          corners_f_l5: number | null
          corners_f_ven: number | null
          da_a_all: number | null
          da_f_all: number | null
          date: string | null
          fixture_id: number | null
          fouls_a_all: number | null
          fouls_f_all: number | null
          ga_all: number | null
          ga_l10: number | null
          ga_l5: number | null
          ga_ven: number | null
          ga1h_all: number | null
          ga1h_l10: number | null
          ga1h_l5: number | null
          ga1h_ven: number | null
          gf_all: number | null
          gf_l10: number | null
          gf_l5: number | null
          gf_ven: number | null
          gf1h_all: number | null
          gf1h_l10: number | null
          gf1h_l5: number | null
          gf1h_ven: number | null
          inside_a_all: number | null
          inside_f_all: number | null
          league_id: number | null
          n_all: number | null
          n_l10: number | null
          n_l5: number | null
          n_ven: number | null
          opponent_id: number | null
          pts_all: number | null
          referee_id: number | null
          season_id: number | null
          shots_a_all: number | null
          shots_f_all: number | null
          sot_a_all: number | null
          sot_a_ven: number | null
          sot_f_all: number | null
          sot_f_ven: number | null
          team_id: number | null
        }
        Insert: {
          act_cards_a?: number | null
          act_cards_f?: number | null
          act_corners_a?: number | null
          act_corners_f?: number | null
          act_ga?: number | null
          act_ga1h?: number | null
          act_gf?: number | null
          act_gf1h?: number | null
          at_home?: boolean | null
          bc_a_all?: number | null
          bc_f_all?: number | null
          bc_n_all?: number | null
          cards_a_all?: number | null
          cards_a_l10?: number | null
          cards_a_l5?: number | null
          cards_a_ven?: number | null
          cards_f_all?: number | null
          cards_f_l10?: number | null
          cards_f_l5?: number | null
          cards_f_ven?: number | null
          corners_a_all?: number | null
          corners_a_l10?: number | null
          corners_a_l5?: number | null
          corners_a_ven?: number | null
          corners_f_all?: number | null
          corners_f_l10?: number | null
          corners_f_l5?: number | null
          corners_f_ven?: number | null
          da_a_all?: number | null
          da_f_all?: number | null
          date?: string | null
          fixture_id?: number | null
          fouls_a_all?: number | null
          fouls_f_all?: number | null
          ga_all?: number | null
          ga_l10?: number | null
          ga_l5?: number | null
          ga_ven?: number | null
          ga1h_all?: number | null
          ga1h_l10?: number | null
          ga1h_l5?: number | null
          ga1h_ven?: number | null
          gf_all?: number | null
          gf_l10?: number | null
          gf_l5?: number | null
          gf_ven?: number | null
          gf1h_all?: number | null
          gf1h_l10?: number | null
          gf1h_l5?: number | null
          gf1h_ven?: number | null
          inside_a_all?: number | null
          inside_f_all?: number | null
          league_id?: number | null
          n_all?: number | null
          n_l10?: number | null
          n_l5?: number | null
          n_ven?: number | null
          opponent_id?: number | null
          pts_all?: number | null
          referee_id?: number | null
          season_id?: number | null
          shots_a_all?: number | null
          shots_f_all?: number | null
          sot_a_all?: number | null
          sot_a_ven?: number | null
          sot_f_all?: number | null
          sot_f_ven?: number | null
          team_id?: number | null
        }
        Update: {
          act_cards_a?: number | null
          act_cards_f?: number | null
          act_corners_a?: number | null
          act_corners_f?: number | null
          act_ga?: number | null
          act_ga1h?: number | null
          act_gf?: number | null
          act_gf1h?: number | null
          at_home?: boolean | null
          bc_a_all?: number | null
          bc_f_all?: number | null
          bc_n_all?: number | null
          cards_a_all?: number | null
          cards_a_l10?: number | null
          cards_a_l5?: number | null
          cards_a_ven?: number | null
          cards_f_all?: number | null
          cards_f_l10?: number | null
          cards_f_l5?: number | null
          cards_f_ven?: number | null
          corners_a_all?: number | null
          corners_a_l10?: number | null
          corners_a_l5?: number | null
          corners_a_ven?: number | null
          corners_f_all?: number | null
          corners_f_l10?: number | null
          corners_f_l5?: number | null
          corners_f_ven?: number | null
          da_a_all?: number | null
          da_f_all?: number | null
          date?: string | null
          fixture_id?: number | null
          fouls_a_all?: number | null
          fouls_f_all?: number | null
          ga_all?: number | null
          ga_l10?: number | null
          ga_l5?: number | null
          ga_ven?: number | null
          ga1h_all?: number | null
          ga1h_l10?: number | null
          ga1h_l5?: number | null
          ga1h_ven?: number | null
          gf_all?: number | null
          gf_l10?: number | null
          gf_l5?: number | null
          gf_ven?: number | null
          gf1h_all?: number | null
          gf1h_l10?: number | null
          gf1h_l5?: number | null
          gf1h_ven?: number | null
          inside_a_all?: number | null
          inside_f_all?: number | null
          league_id?: number | null
          n_all?: number | null
          n_l10?: number | null
          n_l5?: number | null
          n_ven?: number | null
          opponent_id?: number | null
          pts_all?: number | null
          referee_id?: number | null
          season_id?: number | null
          shots_a_all?: number | null
          shots_f_all?: number | null
          sot_a_all?: number | null
          sot_a_ven?: number | null
          sot_f_all?: number | null
          sot_f_ven?: number | null
          team_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_fixagg_brier: {
        Row: {
          fixture_id: number | null
          n_base: number | null
          n_v1: number | null
          n_v4: number | null
          sse_base: number | null
          sse_v1: number | null
          sse_v4: number | null
        }
        Insert: {
          fixture_id?: number | null
          n_base?: number | null
          n_v1?: number | null
          n_v4?: number | null
          sse_base?: number | null
          sse_v1?: number | null
          sse_v4?: number | null
        }
        Update: {
          fixture_id?: number | null
          n_base?: number | null
          n_v1?: number | null
          n_v4?: number | null
          sse_base?: number | null
          sse_v1?: number | null
          sse_v4?: number | null
        }
        Relationships: []
      }
      ai_bt2_fixagg_roi: {
        Row: {
          fixture_id: number | null
          gate: string | null
          n: number | null
          pnl: number | null
          snapshot: string | null
          variant: string | null
        }
        Insert: {
          fixture_id?: number | null
          gate?: string | null
          n?: number | null
          pnl?: number | null
          snapshot?: string | null
          variant?: string | null
        }
        Update: {
          fixture_id?: number | null
          gate?: string | null
          n?: number | null
          pnl?: number | null
          snapshot?: string | null
          variant?: string | null
        }
        Relationships: []
      }
      ai_bt2_lambdas: {
        Row: {
          fixture_id: number | null
          la: number | null
          la1: number | null
          lh: number | null
          lh1: number | null
          variant: string | null
        }
        Insert: {
          fixture_id?: number | null
          la?: number | null
          la1?: number | null
          lh?: number | null
          lh1?: number | null
          variant?: string | null
        }
        Update: {
          fixture_id?: number | null
          la?: number | null
          la1?: number | null
          lh?: number | null
          lh1?: number | null
          variant?: string | null
        }
        Relationships: []
      }
      ai_bt2_lg: {
        Row: {
          fixture_id: number | null
          lg_bc_pt: number | null
          lg_cards_match: number | null
          lg_corners_match: number | null
          lg_fouls_match: number | null
          lg_gpt: number | null
          lg_gpt1h: number | null
          lg_inside_pt: number | null
          lg_n: number | null
          lg_shots_pt: number | null
          lg_sot_pt: number | null
        }
        Insert: {
          fixture_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
        }
        Update: {
          fixture_id?: number | null
          lg_bc_pt?: number | null
          lg_cards_match?: number | null
          lg_corners_match?: number | null
          lg_fouls_match?: number | null
          lg_gpt?: number | null
          lg_gpt1h?: number | null
          lg_inside_pt?: number | null
          lg_n?: number | null
          lg_shots_pt?: number | null
          lg_sot_pt?: number | null
        }
        Relationships: []
      }
      ai_bt2_matches: {
        Row: {
          at_home: boolean | null
          bc_a: number | null
          bc_f: number | null
          cards_a: number | null
          cards_f: number | null
          corners_a: number | null
          corners_f: number | null
          da_a: number | null
          da_f: number | null
          date: string | null
          fixture_id: number | null
          fouls_a: number | null
          fouls_f: number | null
          ga: number | null
          ga1h: number | null
          gf: number | null
          gf1h: number | null
          inside_a: number | null
          inside_f: number | null
          league_id: number | null
          opponent_id: number | null
          poss: number | null
          referee_id: number | null
          season_id: number | null
          shots_a: number | null
          shots_f: number | null
          sot_a: number | null
          sot_f: number | null
          team_id: number | null
        }
        Insert: {
          at_home?: boolean | null
          bc_a?: number | null
          bc_f?: number | null
          cards_a?: number | null
          cards_f?: number | null
          corners_a?: number | null
          corners_f?: number | null
          da_a?: number | null
          da_f?: number | null
          date?: string | null
          fixture_id?: number | null
          fouls_a?: number | null
          fouls_f?: number | null
          ga?: number | null
          ga1h?: number | null
          gf?: number | null
          gf1h?: number | null
          inside_a?: number | null
          inside_f?: number | null
          league_id?: number | null
          opponent_id?: number | null
          poss?: number | null
          referee_id?: number | null
          season_id?: number | null
          shots_a?: number | null
          shots_f?: number | null
          sot_a?: number | null
          sot_f?: number | null
          team_id?: number | null
        }
        Update: {
          at_home?: boolean | null
          bc_a?: number | null
          bc_f?: number | null
          cards_a?: number | null
          cards_f?: number | null
          corners_a?: number | null
          corners_f?: number | null
          da_a?: number | null
          da_f?: number | null
          date?: string | null
          fixture_id?: number | null
          fouls_a?: number | null
          fouls_f?: number | null
          ga?: number | null
          ga1h?: number | null
          gf?: number | null
          gf1h?: number | null
          inside_a?: number | null
          inside_f?: number | null
          league_id?: number | null
          opponent_id?: number | null
          poss?: number | null
          referee_id?: number | null
          season_id?: number | null
          shots_a?: number | null
          shots_f?: number | null
          sot_a?: number | null
          sot_f?: number | null
          team_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_pform: {
        Row: {
          fixture_id: number | null
          n_matched: number | null
          n_starters: number | null
          starters_ga: number | null
          starters_mins: number | null
          team_ga: number | null
          team_id: number | null
          team_mins: number | null
        }
        Insert: {
          fixture_id?: number | null
          n_matched?: number | null
          n_starters?: number | null
          starters_ga?: number | null
          starters_mins?: number | null
          team_ga?: number | null
          team_id?: number | null
          team_mins?: number | null
        }
        Update: {
          fixture_id?: number | null
          n_matched?: number | null
          n_starters?: number | null
          starters_ga?: number | null
          starters_mins?: number | null
          team_ga?: number | null
          team_id?: number | null
          team_mins?: number | null
        }
        Relationships: []
      }
      ai_bt2_picks: {
        Row: {
          emitted_at: string | null
          fixture_id: number | null
          gate: string | null
          league_id: number | null
          line_key: string | null
          market_key: string | null
          odd: number | null
          p_model: number | null
          pnl_flat: number | null
          pnl_k: number | null
          pnv: number | null
          selection_key: string | null
          stake_k: number | null
          variant: string | null
          won: boolean | null
        }
        Insert: {
          emitted_at?: string | null
          fixture_id?: number | null
          gate?: string | null
          league_id?: number | null
          line_key?: string | null
          market_key?: string | null
          odd?: number | null
          p_model?: number | null
          pnl_flat?: number | null
          pnl_k?: number | null
          pnv?: number | null
          selection_key?: string | null
          stake_k?: number | null
          variant?: string | null
          won?: boolean | null
        }
        Update: {
          emitted_at?: string | null
          fixture_id?: number | null
          gate?: string | null
          league_id?: number | null
          line_key?: string | null
          market_key?: string | null
          odd?: number | null
          p_model?: number | null
          pnl_flat?: number | null
          pnl_k?: number | null
          pnv?: number | null
          selection_key?: string | null
          stake_k?: number | null
          variant?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_pm_base: {
        Row: {
          book: number | null
          fixture_id: number | null
          imp_close: number | null
          imp_open: number | null
          kickoff: string | null
          line: number | null
          line_k: number | null
          market_key: string | null
          odds_close: number | null
          odds_open: number | null
          season_id: number | null
          selection_key: string | null
          settlement_status: string | null
        }
        Insert: {
          book?: number | null
          fixture_id?: number | null
          imp_close?: number | null
          imp_open?: number | null
          kickoff?: string | null
          line?: number | null
          line_k?: number | null
          market_key?: string | null
          odds_close?: number | null
          odds_open?: number | null
          season_id?: number | null
          selection_key?: string | null
          settlement_status?: string | null
        }
        Update: {
          book?: number | null
          fixture_id?: number | null
          imp_close?: number | null
          imp_open?: number | null
          kickoff?: string | null
          line?: number | null
          line_k?: number | null
          market_key?: string | null
          odds_close?: number | null
          odds_open?: number | null
          season_id?: number | null
          selection_key?: string | null
          settlement_status?: string | null
        }
        Relationships: []
      }
      ai_bt2_pm_model: {
        Row: {
          book: number | null
          fixture_id: number | null
          kickoff: string | null
          league_id: number | null
          line_k: number | null
          market_key: string | null
          odds: number | null
          p_model: number | null
          pnv: number | null
          praw: number | null
          season_label: string | null
          selection_key: string | null
          snapshot: string | null
          variant: string | null
          won: boolean | null
        }
        Insert: {
          book?: number | null
          fixture_id?: number | null
          kickoff?: string | null
          league_id?: number | null
          line_k?: number | null
          market_key?: string | null
          odds?: number | null
          p_model?: number | null
          pnv?: number | null
          praw?: number | null
          season_label?: string | null
          selection_key?: string | null
          snapshot?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Update: {
          book?: number | null
          fixture_id?: number | null
          kickoff?: string | null
          league_id?: number | null
          line_k?: number | null
          market_key?: string | null
          odds?: number | null
          p_model?: number | null
          pnv?: number | null
          praw?: number | null
          season_label?: string | null
          selection_key?: string | null
          snapshot?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_pm_novig: {
        Row: {
          book: number | null
          fixture_id: number | null
          kickoff: string | null
          line: number | null
          line_k: number | null
          market_key: string | null
          odds_close: number | null
          odds_open: number | null
          pnv_close: number | null
          pnv_open: number | null
          season_id: number | null
          selection_key: string | null
          settlement_status: string | null
          won: boolean | null
        }
        Insert: {
          book?: number | null
          fixture_id?: number | null
          kickoff?: string | null
          line?: number | null
          line_k?: number | null
          market_key?: string | null
          odds_close?: number | null
          odds_open?: number | null
          pnv_close?: number | null
          pnv_open?: number | null
          season_id?: number | null
          selection_key?: string | null
          settlement_status?: string | null
          won?: boolean | null
        }
        Update: {
          book?: number | null
          fixture_id?: number | null
          kickoff?: string | null
          line?: number | null
          line_k?: number | null
          market_key?: string | null
          odds_close?: number | null
          odds_open?: number | null
          pnv_close?: number | null
          pnv_open?: number | null
          season_id?: number | null
          selection_key?: string | null
          settlement_status?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_pm_picks: {
        Row: {
          fixture_id: number | null
          gate: string | null
          kickoff: string | null
          league_id: number | null
          market_key: string | null
          odds: number | null
          p_model: number | null
          pnl_flat: number | null
          pnl_k: number | null
          pnv: number | null
          season_label: string | null
          selection_key: string | null
          snapshot: string | null
          stake_k: number | null
          variant: string | null
          won: boolean | null
        }
        Insert: {
          fixture_id?: number | null
          gate?: string | null
          kickoff?: string | null
          league_id?: number | null
          market_key?: string | null
          odds?: number | null
          p_model?: number | null
          pnl_flat?: number | null
          pnl_k?: number | null
          pnv?: number | null
          season_label?: string | null
          selection_key?: string | null
          snapshot?: string | null
          stake_k?: number | null
          variant?: string | null
          won?: boolean | null
        }
        Update: {
          fixture_id?: number | null
          gate?: string | null
          kickoff?: string | null
          league_id?: number | null
          market_key?: string | null
          odds?: number | null
          p_model?: number | null
          pnl_flat?: number | null
          pnl_k?: number | null
          pnv?: number | null
          season_label?: string | null
          selection_key?: string | null
          snapshot?: string | null
          stake_k?: number | null
          variant?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_preds: {
        Row: {
          date: string | null
          fixture_id: number | null
          league_id: number | null
          line: number | null
          market_key: string | null
          p: number | null
          season_label: string | null
          selection_key: string | null
          variant: string | null
          won: boolean | null
        }
        Insert: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_label?: string | null
          selection_key?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Update: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_label?: string | null
          selection_key?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_probs: {
        Row: {
          fixture_id: number | null
          p_away: number | null
          p_btts: number | null
          p_draw: number | null
          p_home: number | null
          p_o05h: number | null
          p_o15: number | null
          p_o15h: number | null
          p_o25: number | null
          p_o35: number | null
          variant: string | null
        }
        Insert: {
          fixture_id?: number | null
          p_away?: number | null
          p_btts?: number | null
          p_draw?: number | null
          p_home?: number | null
          p_o05h?: number | null
          p_o15?: number | null
          p_o15h?: number | null
          p_o25?: number | null
          p_o35?: number | null
          variant?: string | null
        }
        Update: {
          fixture_id?: number | null
          p_away?: number | null
          p_btts?: number | null
          p_draw?: number | null
          p_home?: number | null
          p_o05h?: number | null
          p_o15?: number | null
          p_o15h?: number | null
          p_o25?: number | null
          p_o35?: number | null
          variant?: string | null
        }
        Relationships: []
      }
      ai_bt2_rank: {
        Row: {
          fixture_id: number | null
          n_all: number | null
          n_below: number | null
          n_opp: number | null
          ppg: number | null
          team_id: number | null
        }
        Insert: {
          fixture_id?: number | null
          n_all?: number | null
          n_below?: number | null
          n_opp?: number | null
          ppg?: number | null
          team_id?: number | null
        }
        Update: {
          fixture_id?: number | null
          n_all?: number | null
          n_below?: number | null
          n_opp?: number | null
          ppg?: number | null
          team_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_ref: {
        Row: {
          fixture_id: number | null
          ref_cards: number | null
          ref_fouls: number | null
          ref_n: number | null
          referee_id: number | null
        }
        Insert: {
          fixture_id?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          referee_id?: number | null
        }
        Update: {
          fixture_id?: number | null
          ref_cards?: number | null
          ref_fouls?: number | null
          ref_n?: number | null
          referee_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_report: {
        Row: {
          brier: number | null
          created_at: string | null
          dim: string | null
          dim2: string | null
          n: number | null
          n_premium: number | null
          n_solida: number | null
          section: string | null
          variant: string | null
          wr_premium: number | null
          wr_solida: number | null
        }
        Insert: {
          brier?: number | null
          created_at?: string | null
          dim?: string | null
          dim2?: string | null
          n?: number | null
          n_premium?: number | null
          n_solida?: number | null
          section?: string | null
          variant?: string | null
          wr_premium?: number | null
          wr_solida?: number | null
        }
        Update: {
          brier?: number | null
          created_at?: string | null
          dim?: string | null
          dim2?: string | null
          n?: number | null
          n_premium?: number | null
          n_solida?: number | null
          section?: string | null
          variant?: string | null
          wr_premium?: number | null
          wr_solida?: number | null
        }
        Relationships: []
      }
      ai_bt2_rest: {
        Row: {
          fixture_id: number | null
          rest_days: number | null
          team_id: number | null
        }
        Insert: {
          fixture_id?: number | null
          rest_days?: number | null
          team_id?: number | null
        }
        Update: {
          fixture_id?: number | null
          rest_days?: number | null
          team_id?: number | null
        }
        Relationships: []
      }
      ai_bt2_stats_preds: {
        Row: {
          date: string | null
          fixture_id: number | null
          league_id: number | null
          line: number | null
          market_key: string | null
          p: number | null
          season_label: string | null
          selection_key: string | null
          variant: string | null
          won: boolean | null
        }
        Insert: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_label?: string | null
          selection_key?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Update: {
          date?: string | null
          fixture_id?: number | null
          league_id?: number | null
          line?: number | null
          market_key?: string | null
          p?: number | null
          season_label?: string | null
          selection_key?: string | null
          variant?: string | null
          won?: boolean | null
        }
        Relationships: []
      }
      ai_bt2_xg: {
        Row: {
          fixture_id: number | null
          league_id: number | null
          season_id: number | null
          team_id: number | null
          xg_a: number | null
          xg_f: number | null
          xg_n: number | null
        }
        Insert: {
          fixture_id?: number | null
          league_id?: number | null
          season_id?: number | null
          team_id?: number | null
          xg_a?: number | null
          xg_f?: number | null
          xg_n?: number | null
        }
        Update: {
          fixture_id?: number | null
          league_id?: number | null
          season_id?: number | null
          team_id?: number | null
          xg_a?: number | null
          xg_f?: number | null
          xg_n?: number | null
        }
        Relationships: []
      }
      ai_shadow_emissions: {
        Row: {
          analysis_horizon: string
          betting_shadow_class: string | null
          bookmaker_id: number | null
          created_at: string
          edge_novig: number | null
          expected_value: number | null
          fixture_id: number
          h_blend_experiment: boolean | null
          handicap: number | null
          id: number
          implied_prob_at_emit: number | null
          line: number | null
          market_family: string | null
          market_id: number | null
          market_key: string | null
          meta: Json | null
          minutes_to_kickoff_at_emit: number | null
          odds_at_emit: number | null
          p_blend: number | null
          p_model: number | null
          p_novig: number | null
          prediction_class: string | null
          prediction_key_base: string
          qualifies_value_bet: boolean | null
          quality_class: string | null
          raw_model_version: string
          selection_key: string | null
          selection_label: string | null
          shadow_run_id: number
          source_odd_id: number | null
          source_type: string
          total: number | null
          value_gate: string | null
        }
        Insert: {
          analysis_horizon: string
          betting_shadow_class?: string | null
          bookmaker_id?: number | null
          created_at?: string
          edge_novig?: number | null
          expected_value?: number | null
          fixture_id: number
          h_blend_experiment?: boolean | null
          handicap?: number | null
          id?: never
          implied_prob_at_emit?: number | null
          line?: number | null
          market_family?: string | null
          market_id?: number | null
          market_key?: string | null
          meta?: Json | null
          minutes_to_kickoff_at_emit?: number | null
          odds_at_emit?: number | null
          p_blend?: number | null
          p_model?: number | null
          p_novig?: number | null
          prediction_class?: string | null
          prediction_key_base: string
          qualifies_value_bet?: boolean | null
          quality_class?: string | null
          raw_model_version: string
          selection_key?: string | null
          selection_label?: string | null
          shadow_run_id: number
          source_odd_id?: number | null
          source_type?: string
          total?: number | null
          value_gate?: string | null
        }
        Update: {
          analysis_horizon?: string
          betting_shadow_class?: string | null
          bookmaker_id?: number | null
          created_at?: string
          edge_novig?: number | null
          expected_value?: number | null
          fixture_id?: number
          h_blend_experiment?: boolean | null
          handicap?: number | null
          id?: never
          implied_prob_at_emit?: number | null
          line?: number | null
          market_family?: string | null
          market_id?: number | null
          market_key?: string | null
          meta?: Json | null
          minutes_to_kickoff_at_emit?: number | null
          odds_at_emit?: number | null
          p_blend?: number | null
          p_model?: number | null
          p_novig?: number | null
          prediction_class?: string | null
          prediction_key_base?: string
          qualifies_value_bet?: boolean | null
          quality_class?: string | null
          raw_model_version?: string
          selection_key?: string | null
          selection_label?: string | null
          shadow_run_id?: number
          source_odd_id?: number | null
          source_type?: string
          total?: number | null
          value_gate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_shadow_emissions_shadow_run_id_fkey"
            columns: ["shadow_run_id"]
            isOneToOne: false
            referencedRelation: "ai_shadow_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_shadow_runs: {
        Row: {
          analysis_horizon: string
          emissions_written: number
          fixture_id: number
          id: number
          kickoff_at: string | null
          lambda_away: number | null
          lambda_home: number | null
          minutes_to_kickoff: number | null
          model_variants: Json | null
          raw_model_version: string
          run_at: string
          status: string
        }
        Insert: {
          analysis_horizon: string
          emissions_written?: number
          fixture_id: number
          id?: number
          kickoff_at?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          minutes_to_kickoff?: number | null
          model_variants?: Json | null
          raw_model_version: string
          run_at?: string
          status?: string
        }
        Update: {
          analysis_horizon?: string
          emissions_written?: number
          fixture_id?: number
          id?: number
          kickoff_at?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          minutes_to_kickoff?: number | null
          model_variants?: Json | null
          raw_model_version?: string
          run_at?: string
          status?: string
        }
        Relationships: []
      }
      ai_stats_analysis_queue: {
        Row: {
          fixture_id: number
          last_error: string | null
          priority: number | null
          processed_at: string | null
          queued_at: string
          source: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          fixture_id: number
          last_error?: string | null
          priority?: number | null
          processed_at?: string | null
          queued_at?: string
          source?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          fixture_id?: number
          last_error?: string | null
          priority?: number | null
          processed_at?: string | null
          queued_at?: string
          source?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_stats_league_averages: {
        Row: {
          avg_away_for: number | null
          avg_home_for: number | null
          avg_match_total: number | null
          league_id: number
          matches_n: number
          refreshed_at: string
          season_id: number
          stat_key: string
        }
        Insert: {
          avg_away_for?: number | null
          avg_home_for?: number | null
          avg_match_total?: number | null
          league_id: number
          matches_n: number
          refreshed_at?: string
          season_id: number
          stat_key: string
        }
        Update: {
          avg_away_for?: number | null
          avg_home_for?: number | null
          avg_match_total?: number | null
          league_id?: number
          matches_n?: number
          refreshed_at?: string
          season_id?: number
          stat_key?: string
        }
        Relationships: []
      }
      ai_stats_league_shot_zone_averages: {
        Row: {
          box_central_pm: number | null
          box_wide_pm: number | null
          league_id: number
          matches_n: number
          outside_pm: number | null
          refreshed_at: string
          season_id: number
          shots_pm: number | null
          sot_rate: number | null
        }
        Insert: {
          box_central_pm?: number | null
          box_wide_pm?: number | null
          league_id: number
          matches_n: number
          outside_pm?: number | null
          refreshed_at?: string
          season_id: number
          shots_pm?: number | null
          sot_rate?: number | null
        }
        Update: {
          box_central_pm?: number | null
          box_wide_pm?: number | null
          league_id?: number
          matches_n?: number
          outside_pm?: number | null
          refreshed_at?: string
          season_id?: number
          shots_pm?: number | null
          sot_rate?: number | null
        }
        Relationships: []
      }
      ai_stats_market_registry: {
        Row: {
          card_threshold: number | null
          correlation_family: string
          created_at: string
          enabled: boolean
          fixed_line: number | null
          market_id: number
          market_key: string
          max_odds: number | null
          min_edge_pct: number
          min_ev_pct: number
          period: string
          prediction_ai_enabled: boolean
          scope_type: string
          selection_model: string | null
          stat_key: string
          updated_at: string
        }
        Insert: {
          card_threshold?: number | null
          correlation_family: string
          created_at?: string
          enabled?: boolean
          fixed_line?: number | null
          market_id: number
          market_key: string
          max_odds?: number | null
          min_edge_pct?: number
          min_ev_pct?: number
          period?: string
          prediction_ai_enabled?: boolean
          scope_type: string
          selection_model?: string | null
          stat_key: string
          updated_at?: string
        }
        Update: {
          card_threshold?: number | null
          correlation_family?: string
          created_at?: string
          enabled?: boolean
          fixed_line?: number | null
          market_id?: number
          market_key?: string
          max_odds?: number | null
          min_edge_pct?: number
          min_ev_pct?: number
          period?: string
          prediction_ai_enabled?: boolean
          scope_type?: string
          selection_model?: string | null
          stat_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_stats_player_shot_profile: {
        Row: {
          box_central_share: number | null
          box_wide_share: number | null
          fixtures_n: number
          goals_total: number
          league_id: number
          outside_share: number | null
          player_id: number
          refreshed_at: string
          season_id: number
          shots_total: number
          sot_rate: number | null
          sot_total: number
          xg_per_shot: number | null
          xgot_per_shot: number | null
        }
        Insert: {
          box_central_share?: number | null
          box_wide_share?: number | null
          fixtures_n: number
          goals_total: number
          league_id: number
          outside_share?: number | null
          player_id: number
          refreshed_at?: string
          season_id: number
          shots_total: number
          sot_rate?: number | null
          sot_total: number
          xg_per_shot?: number | null
          xgot_per_shot?: number | null
        }
        Update: {
          box_central_share?: number | null
          box_wide_share?: number | null
          fixtures_n?: number
          goals_total?: number
          league_id?: number
          outside_share?: number | null
          player_id?: number
          refreshed_at?: string
          season_id?: number
          shots_total?: number
          sot_rate?: number | null
          sot_total?: number
          xg_per_shot?: number | null
          xgot_per_shot?: number | null
        }
        Relationships: []
      }
      ai_stats_team_shot_concession: {
        Row: {
          box_central_conceded_pm: number | null
          box_wide_conceded_pm: number | null
          league_id: number
          matches_n: number
          outside_conceded_pm: number | null
          refreshed_at: string
          season_id: number
          shots_conceded_pm: number | null
          sot_conceded_pm: number | null
          sot_rate_allowed: number | null
          team_id: number
          xg_per_shot_allowed: number | null
        }
        Insert: {
          box_central_conceded_pm?: number | null
          box_wide_conceded_pm?: number | null
          league_id: number
          matches_n: number
          outside_conceded_pm?: number | null
          refreshed_at?: string
          season_id: number
          shots_conceded_pm?: number | null
          sot_conceded_pm?: number | null
          sot_rate_allowed?: number | null
          team_id: number
          xg_per_shot_allowed?: number | null
        }
        Update: {
          box_central_conceded_pm?: number | null
          box_wide_conceded_pm?: number | null
          league_id?: number
          matches_n?: number
          outside_conceded_pm?: number | null
          refreshed_at?: string
          season_id?: number
          shots_conceded_pm?: number | null
          sot_conceded_pm?: number | null
          sot_rate_allowed?: number | null
          team_id?: number
          xg_per_shot_allowed?: number | null
        }
        Relationships: []
      }
      ballcoordinates: {
        Row: {
          added_time: number | null
          bodypart: string | null
          fixture_id: number | null
          goalmouth_location: string | null
          goalmouthcoordinates_x: number | null
          goalmouthcoordinates_y: number | null
          goalmouthcoordinates_z: number | null
          id: number
          imported_at: string
          is_goal: boolean | null
          last_updated: string
          payload_hash: string | null
          period_time_seconds: number | null
          player_id: number | null
          playercoordinates_x: number | null
          playercoordinates_y: number | null
          raw: Json | null
          shottype: string | null
          situation: string | null
          source: string
          source_fixture_id: number | null
          source_shot_key: string | null
          team_id: number | null
          time: number | null
          time_seconds: number | null
          xg: number | null
          xgot: number | null
        }
        Insert: {
          added_time?: number | null
          bodypart?: string | null
          fixture_id?: number | null
          goalmouth_location?: string | null
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          id?: number
          imported_at?: string
          is_goal?: boolean | null
          last_updated?: string
          payload_hash?: string | null
          period_time_seconds?: number | null
          player_id?: number | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          raw?: Json | null
          shottype?: string | null
          situation?: string | null
          source?: string
          source_fixture_id?: number | null
          source_shot_key?: string | null
          team_id?: number | null
          time?: number | null
          time_seconds?: number | null
          xg?: number | null
          xgot?: number | null
        }
        Update: {
          added_time?: number | null
          bodypart?: string | null
          fixture_id?: number | null
          goalmouth_location?: string | null
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          id?: number
          imported_at?: string
          is_goal?: boolean | null
          last_updated?: string
          payload_hash?: string | null
          period_time_seconds?: number | null
          player_id?: number | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          raw?: Json | null
          shottype?: string | null
          situation?: string | null
          source?: string
          source_fixture_id?: number | null
          source_shot_key?: string | null
          team_id?: number | null
          time?: number | null
          time_seconds?: number | null
          xg?: number | null
          xgot?: number | null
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
      bookmakers: {
        Row: {
          id: number
          last_updated: string
          legacy_id: number | null
          name: string | null
        }
        Insert: {
          id: number
          last_updated?: string
          legacy_id?: number | null
          name?: string | null
        }
        Update: {
          id?: number
          last_updated?: string
          legacy_id?: number | null
          name?: string | null
        }
        Relationships: []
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
            foreignKeyName: "coaches_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
          },
          {
            foreignKeyName: "coaches_nationality_id_fkey"
            columns: ["nationality_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaches_nationality_id_fkey"
            columns: ["nationality_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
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
      feature_snapshots: {
        Row: {
          away_away_avg_goals_against: number | null
          away_away_avg_goals_against_1h: number | null
          away_away_avg_goals_for: number | null
          away_away_avg_goals_for_1h: number | null
          away_away_avg_shots_on_target_against: number | null
          away_away_avg_shots_on_target_for: number | null
          away_away_matches: number | null
          away_away_xg_against: number | null
          away_away_xg_for: number | null
          away_away_xg_matches: number | null
          away_elo: number | null
          away_general_avg_goals_against: number | null
          away_general_avg_goals_against_1h: number | null
          away_general_avg_goals_for: number | null
          away_general_avg_goals_for_1h: number | null
          away_general_bc_against: number | null
          away_general_bc_for: number | null
          away_general_matches: number | null
          away_general_si_against: number | null
          away_general_si_for: number | null
          away_general_xg_against: number | null
          away_general_xg_for: number | null
          away_general_xg_matches: number | null
          away_general_xgot_against: number | null
          away_general_xgot_for: number | null
          away_last10_away_avg_goals_against: number | null
          away_last10_away_avg_goals_against_1h: number | null
          away_last10_away_avg_goals_for: number | null
          away_last10_away_avg_goals_for_1h: number | null
          away_last5_away_avg_goals_against: number | null
          away_last5_away_avg_goals_against_1h: number | null
          away_last5_away_avg_goals_for: number | null
          away_last5_away_avg_goals_for_1h: number | null
          away_played: number | null
          away_points: number | null
          away_rest_days: number | null
          away_team_id: number | null
          captured_at: string | null
          fixture_date: string | null
          fixture_id: number
          home_elo: number | null
          home_general_avg_goals_against: number | null
          home_general_avg_goals_against_1h: number | null
          home_general_avg_goals_for: number | null
          home_general_avg_goals_for_1h: number | null
          home_general_bc_against: number | null
          home_general_bc_for: number | null
          home_general_matches: number | null
          home_general_si_against: number | null
          home_general_si_for: number | null
          home_general_xg_against: number | null
          home_general_xg_for: number | null
          home_general_xg_matches: number | null
          home_general_xgot_against: number | null
          home_general_xgot_for: number | null
          home_home_avg_goals_against: number | null
          home_home_avg_goals_against_1h: number | null
          home_home_avg_goals_for: number | null
          home_home_avg_goals_for_1h: number | null
          home_home_avg_shots_on_target_against: number | null
          home_home_avg_shots_on_target_for: number | null
          home_home_matches: number | null
          home_home_xg_against: number | null
          home_home_xg_for: number | null
          home_home_xg_matches: number | null
          home_last10_home_avg_goals_against: number | null
          home_last10_home_avg_goals_against_1h: number | null
          home_last10_home_avg_goals_for: number | null
          home_last10_home_avg_goals_for_1h: number | null
          home_last5_home_avg_goals_against: number | null
          home_last5_home_avg_goals_against_1h: number | null
          home_last5_home_avg_goals_for: number | null
          home_last5_home_avg_goals_for_1h: number | null
          home_played: number | null
          home_points: number | null
          home_rest_days: number | null
          home_team_id: number | null
          league_avg_bc_for: number | null
          league_avg_goals_against: number | null
          league_avg_goals_for: number | null
          league_avg_goals_for_1h: number | null
          league_avg_si_for: number | null
          league_avg_sot_against: number | null
          league_avg_sot_for: number | null
          league_avg_xg_against: number | null
          league_avg_xg_for: number | null
          league_avg_xgot_against: number | null
          league_avg_xgot_for: number | null
          league_id: number | null
          season_id: number | null
        }
        Insert: {
          away_away_avg_goals_against?: number | null
          away_away_avg_goals_against_1h?: number | null
          away_away_avg_goals_for?: number | null
          away_away_avg_goals_for_1h?: number | null
          away_away_avg_shots_on_target_against?: number | null
          away_away_avg_shots_on_target_for?: number | null
          away_away_matches?: number | null
          away_away_xg_against?: number | null
          away_away_xg_for?: number | null
          away_away_xg_matches?: number | null
          away_elo?: number | null
          away_general_avg_goals_against?: number | null
          away_general_avg_goals_against_1h?: number | null
          away_general_avg_goals_for?: number | null
          away_general_avg_goals_for_1h?: number | null
          away_general_bc_against?: number | null
          away_general_bc_for?: number | null
          away_general_matches?: number | null
          away_general_si_against?: number | null
          away_general_si_for?: number | null
          away_general_xg_against?: number | null
          away_general_xg_for?: number | null
          away_general_xg_matches?: number | null
          away_general_xgot_against?: number | null
          away_general_xgot_for?: number | null
          away_last10_away_avg_goals_against?: number | null
          away_last10_away_avg_goals_against_1h?: number | null
          away_last10_away_avg_goals_for?: number | null
          away_last10_away_avg_goals_for_1h?: number | null
          away_last5_away_avg_goals_against?: number | null
          away_last5_away_avg_goals_against_1h?: number | null
          away_last5_away_avg_goals_for?: number | null
          away_last5_away_avg_goals_for_1h?: number | null
          away_played?: number | null
          away_points?: number | null
          away_rest_days?: number | null
          away_team_id?: number | null
          captured_at?: string | null
          fixture_date?: string | null
          fixture_id: number
          home_elo?: number | null
          home_general_avg_goals_against?: number | null
          home_general_avg_goals_against_1h?: number | null
          home_general_avg_goals_for?: number | null
          home_general_avg_goals_for_1h?: number | null
          home_general_bc_against?: number | null
          home_general_bc_for?: number | null
          home_general_matches?: number | null
          home_general_si_against?: number | null
          home_general_si_for?: number | null
          home_general_xg_against?: number | null
          home_general_xg_for?: number | null
          home_general_xg_matches?: number | null
          home_general_xgot_against?: number | null
          home_general_xgot_for?: number | null
          home_home_avg_goals_against?: number | null
          home_home_avg_goals_against_1h?: number | null
          home_home_avg_goals_for?: number | null
          home_home_avg_goals_for_1h?: number | null
          home_home_avg_shots_on_target_against?: number | null
          home_home_avg_shots_on_target_for?: number | null
          home_home_matches?: number | null
          home_home_xg_against?: number | null
          home_home_xg_for?: number | null
          home_home_xg_matches?: number | null
          home_last10_home_avg_goals_against?: number | null
          home_last10_home_avg_goals_against_1h?: number | null
          home_last10_home_avg_goals_for?: number | null
          home_last10_home_avg_goals_for_1h?: number | null
          home_last5_home_avg_goals_against?: number | null
          home_last5_home_avg_goals_against_1h?: number | null
          home_last5_home_avg_goals_for?: number | null
          home_last5_home_avg_goals_for_1h?: number | null
          home_played?: number | null
          home_points?: number | null
          home_rest_days?: number | null
          home_team_id?: number | null
          league_avg_bc_for?: number | null
          league_avg_goals_against?: number | null
          league_avg_goals_for?: number | null
          league_avg_goals_for_1h?: number | null
          league_avg_si_for?: number | null
          league_avg_sot_against?: number | null
          league_avg_sot_for?: number | null
          league_avg_xg_against?: number | null
          league_avg_xg_for?: number | null
          league_avg_xgot_against?: number | null
          league_avg_xgot_for?: number | null
          league_id?: number | null
          season_id?: number | null
        }
        Update: {
          away_away_avg_goals_against?: number | null
          away_away_avg_goals_against_1h?: number | null
          away_away_avg_goals_for?: number | null
          away_away_avg_goals_for_1h?: number | null
          away_away_avg_shots_on_target_against?: number | null
          away_away_avg_shots_on_target_for?: number | null
          away_away_matches?: number | null
          away_away_xg_against?: number | null
          away_away_xg_for?: number | null
          away_away_xg_matches?: number | null
          away_elo?: number | null
          away_general_avg_goals_against?: number | null
          away_general_avg_goals_against_1h?: number | null
          away_general_avg_goals_for?: number | null
          away_general_avg_goals_for_1h?: number | null
          away_general_bc_against?: number | null
          away_general_bc_for?: number | null
          away_general_matches?: number | null
          away_general_si_against?: number | null
          away_general_si_for?: number | null
          away_general_xg_against?: number | null
          away_general_xg_for?: number | null
          away_general_xg_matches?: number | null
          away_general_xgot_against?: number | null
          away_general_xgot_for?: number | null
          away_last10_away_avg_goals_against?: number | null
          away_last10_away_avg_goals_against_1h?: number | null
          away_last10_away_avg_goals_for?: number | null
          away_last10_away_avg_goals_for_1h?: number | null
          away_last5_away_avg_goals_against?: number | null
          away_last5_away_avg_goals_against_1h?: number | null
          away_last5_away_avg_goals_for?: number | null
          away_last5_away_avg_goals_for_1h?: number | null
          away_played?: number | null
          away_points?: number | null
          away_rest_days?: number | null
          away_team_id?: number | null
          captured_at?: string | null
          fixture_date?: string | null
          fixture_id?: number
          home_elo?: number | null
          home_general_avg_goals_against?: number | null
          home_general_avg_goals_against_1h?: number | null
          home_general_avg_goals_for?: number | null
          home_general_avg_goals_for_1h?: number | null
          home_general_bc_against?: number | null
          home_general_bc_for?: number | null
          home_general_matches?: number | null
          home_general_si_against?: number | null
          home_general_si_for?: number | null
          home_general_xg_against?: number | null
          home_general_xg_for?: number | null
          home_general_xg_matches?: number | null
          home_general_xgot_against?: number | null
          home_general_xgot_for?: number | null
          home_home_avg_goals_against?: number | null
          home_home_avg_goals_against_1h?: number | null
          home_home_avg_goals_for?: number | null
          home_home_avg_goals_for_1h?: number | null
          home_home_avg_shots_on_target_against?: number | null
          home_home_avg_shots_on_target_for?: number | null
          home_home_matches?: number | null
          home_home_xg_against?: number | null
          home_home_xg_for?: number | null
          home_home_xg_matches?: number | null
          home_last10_home_avg_goals_against?: number | null
          home_last10_home_avg_goals_against_1h?: number | null
          home_last10_home_avg_goals_for?: number | null
          home_last10_home_avg_goals_for_1h?: number | null
          home_last5_home_avg_goals_against?: number | null
          home_last5_home_avg_goals_against_1h?: number | null
          home_last5_home_avg_goals_for?: number | null
          home_last5_home_avg_goals_for_1h?: number | null
          home_played?: number | null
          home_points?: number | null
          home_rest_days?: number | null
          home_team_id?: number | null
          league_avg_bc_for?: number | null
          league_avg_goals_against?: number | null
          league_avg_goals_for?: number | null
          league_avg_goals_for_1h?: number | null
          league_avg_si_for?: number | null
          league_avg_sot_against?: number | null
          league_avg_sot_for?: number | null
          league_avg_xg_against?: number | null
          league_avg_xg_for?: number | null
          league_avg_xgot_against?: number | null
          league_avg_xgot_for?: number | null
          league_id?: number | null
          season_id?: number | null
        }
        Relationships: []
      }
      fixture_mapping_sofascore: {
        Row: {
          attempts: number
          candidate_count: number
          confidence: number | null
          created_at: string
          internal_fixture_id: number
          kickoff_diff_minutes: number | null
          last_checked_at: string | null
          last_error: string | null
          league_id: number | null
          mapping_status: string
          match_method: string | null
          matched_at: string | null
          next_retry_at: string | null
          season_id: number | null
          shotmap_hash: string | null
          shotmap_last_imported_at: string | null
          shotmap_status: string
          sofascore_away_team_id: number | null
          sofascore_event_id: number | null
          sofascore_event_slug: string | null
          sofascore_home_team_id: number | null
          sofascore_season_id: number | null
          sofascore_tournament_id: number | null
          source_payload: Json | null
          updated_at: string
        }
        Insert: {
          attempts?: number
          candidate_count?: number
          confidence?: number | null
          created_at?: string
          internal_fixture_id: number
          kickoff_diff_minutes?: number | null
          last_checked_at?: string | null
          last_error?: string | null
          league_id?: number | null
          mapping_status?: string
          match_method?: string | null
          matched_at?: string | null
          next_retry_at?: string | null
          season_id?: number | null
          shotmap_hash?: string | null
          shotmap_last_imported_at?: string | null
          shotmap_status?: string
          sofascore_away_team_id?: number | null
          sofascore_event_id?: number | null
          sofascore_event_slug?: string | null
          sofascore_home_team_id?: number | null
          sofascore_season_id?: number | null
          sofascore_tournament_id?: number | null
          source_payload?: Json | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          candidate_count?: number
          confidence?: number | null
          created_at?: string
          internal_fixture_id?: number
          kickoff_diff_minutes?: number | null
          last_checked_at?: string | null
          last_error?: string | null
          league_id?: number | null
          mapping_status?: string
          match_method?: string | null
          matched_at?: string | null
          next_retry_at?: string | null
          season_id?: number | null
          shotmap_hash?: string | null
          shotmap_last_imported_at?: string | null
          shotmap_status?: string
          sofascore_away_team_id?: number | null
          sofascore_event_id?: number | null
          sofascore_event_slug?: string | null
          sofascore_home_team_id?: number | null
          sofascore_season_id?: number | null
          sofascore_tournament_id?: number | null
          source_payload?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixture_mapping_sofascore_internal_fixture_id_fkey"
            columns: ["internal_fixture_id"]
            isOneToOne: true
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixture_mapping_sofascore_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixture_mapping_sofascore_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixture_mapping_sofascore_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures: {
        Row: {
          away_team_id: number | null
          date: string | null
          home_team_id: number | null
          ht_away: number | null
          ht_home: number | null
          id: number
          last_updated: string | null
          league_id: number | null
          lineups_away: string | null
          lineups_home: string | null
          name_round: string | null
          referee_id: number | null
          round: string | null
          score_away: number | null
          score_home: number | null
          season_id: number | null
          stage_id: number | null
          status: string | null
          type_id: number | null
        }
        Insert: {
          away_team_id?: number | null
          date?: string | null
          home_team_id?: number | null
          ht_away?: number | null
          ht_home?: number | null
          id: number
          last_updated?: string | null
          league_id?: number | null
          lineups_away?: string | null
          lineups_home?: string | null
          name_round?: string | null
          referee_id?: number | null
          round?: string | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          stage_id?: number | null
          status?: string | null
          type_id?: number | null
        }
        Update: {
          away_team_id?: number | null
          date?: string | null
          home_team_id?: number | null
          ht_away?: number | null
          ht_home?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          lineups_away?: string | null
          lineups_home?: string | null
          name_round?: string | null
          referee_id?: number | null
          round?: string | null
          score_away?: number | null
          score_home?: number | null
          season_id?: number | null
          stage_id?: number | null
          status?: string | null
          type_id?: number | null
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
            referencedRelation: "home_leagues_with_colors"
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
            foreignKeyName: "fixtures_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "type"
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_colors_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_market_profiles: {
        Row: {
          league_id: number
          market_key: string
          measured_n: number | null
          measured_roi: number | null
          stake_multiplier: number
          status: string
          updated_at: string
        }
        Insert: {
          league_id: number
          market_key: string
          measured_n?: number | null
          measured_roi?: number | null
          stake_multiplier?: number
          status?: string
          updated_at?: string
        }
        Update: {
          league_id?: number
          market_key?: string
          measured_n?: number | null
          measured_roi?: number | null
          stake_multiplier?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          sub_type: string | null
          type: string | null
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
          sub_type?: string | null
          type?: string | null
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
          sub_type?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_leagues_country"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_leagues_country"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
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
      market_whitelist: {
        Row: {
          market_key: string
          max_odd: number
          measured_n: number | null
          measured_roi: number | null
          min_edge: number
          min_odd: number
          reason: string | null
          status: string
          updated_at: string
        }
        Insert: {
          market_key: string
          max_odd?: number
          measured_n?: number | null
          measured_roi?: number | null
          min_edge?: number
          min_odd?: number
          reason?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          market_key?: string
          max_odd?: number
          measured_n?: number | null
          measured_roi?: number | null
          min_edge?: number
          min_odd?: number
          reason?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      markets: {
        Row: {
          developer_name: string
          has_winning_calculations: boolean
          id: number
          last_updated: string
          legacy_id: number | null
          name: string
        }
        Insert: {
          developer_name: string
          has_winning_calculations?: boolean
          id: number
          last_updated?: string
          legacy_id?: number | null
          name: string
        }
        Update: {
          developer_name?: string
          has_winning_calculations?: boolean
          id?: number
          last_updated?: string
          legacy_id?: number | null
          name?: string
        }
        Relationships: []
      }
      match_overview_generations: {
        Row: {
          angle_kind: string
          attempt_count: number
          completion_tokens: number | null
          content_mode: string | null
          content_tier: string
          created_at: string
          data_snapshot_at: string
          finished_at: string | null
          fixture_id: number
          generation_key: string
          id: number
          latency_ms: number | null
          locale_set_version: string
          model_slug: string | null
          narrative_plan_hash: string
          narrative_plan_id: string
          narrative_shape: string
          policy_version: string
          processing_started_at: string
          prompt_tokens: number | null
          prompt_version: string
          provider_request_id: string | null
          published_at: string | null
          refresh_kind: string
          rejection_code: string | null
          request_budget_limit: number | null
          request_budget_used: number | null
          scenario_id: string | null
          scheduled_at: string
          schema_version: string
          source_hash: string
          status: string
          style_version: string
          validated_at: string | null
          validation_summary: Json
        }
        Insert: {
          angle_kind: string
          attempt_count?: number
          completion_tokens?: number | null
          content_mode?: string | null
          content_tier: string
          created_at?: string
          data_snapshot_at: string
          finished_at?: string | null
          fixture_id: number
          generation_key: string
          id?: number
          latency_ms?: number | null
          locale_set_version: string
          model_slug?: string | null
          narrative_plan_hash: string
          narrative_plan_id: string
          narrative_shape: string
          policy_version: string
          processing_started_at?: string
          prompt_tokens?: number | null
          prompt_version: string
          provider_request_id?: string | null
          published_at?: string | null
          refresh_kind: string
          rejection_code?: string | null
          request_budget_limit?: number | null
          request_budget_used?: number | null
          scenario_id?: string | null
          scheduled_at: string
          schema_version: string
          source_hash: string
          status: string
          style_version: string
          validated_at?: string | null
          validation_summary?: Json
        }
        Update: {
          angle_kind?: string
          attempt_count?: number
          completion_tokens?: number | null
          content_mode?: string | null
          content_tier?: string
          created_at?: string
          data_snapshot_at?: string
          finished_at?: string | null
          fixture_id?: number
          generation_key?: string
          id?: number
          latency_ms?: number | null
          locale_set_version?: string
          model_slug?: string | null
          narrative_plan_hash?: string
          narrative_plan_id?: string
          narrative_shape?: string
          policy_version?: string
          processing_started_at?: string
          prompt_tokens?: number | null
          prompt_version?: string
          provider_request_id?: string | null
          published_at?: string | null
          refresh_kind?: string
          rejection_code?: string | null
          request_budget_limit?: number | null
          request_budget_used?: number | null
          scenario_id?: string | null
          scheduled_at?: string
          schema_version?: string
          source_hash?: string
          status?: string
          style_version?: string
          validated_at?: string | null
          validation_summary?: Json
        }
        Relationships: [
          {
            foreignKeyName: "match_overview_generations_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      match_overview_localizations: {
        Row: {
          away_body: string | null
          away_claim_ids: string[]
          away_evidence_ids: string[]
          away_heading: string | null
          away_target_tab: string | null
          generation_id: number
          headline: string
          home_body: string | null
          home_claim_ids: string[]
          home_evidence_ids: string[]
          home_heading: string | null
          home_target_tab: string | null
          lead: string
          locale: string
          matchup_body: string | null
          matchup_claim_ids: string[]
          matchup_evidence_ids: string[]
          matchup_heading: string | null
          matchup_target_tab: string | null
          opening_claim_ids: string[]
          opening_evidence_ids: string[]
          validation_status: string
        }
        Insert: {
          away_body?: string | null
          away_claim_ids?: string[]
          away_evidence_ids?: string[]
          away_heading?: string | null
          away_target_tab?: string | null
          generation_id: number
          headline: string
          home_body?: string | null
          home_claim_ids?: string[]
          home_evidence_ids?: string[]
          home_heading?: string | null
          home_target_tab?: string | null
          lead: string
          locale: string
          matchup_body?: string | null
          matchup_claim_ids?: string[]
          matchup_evidence_ids?: string[]
          matchup_heading?: string | null
          matchup_target_tab?: string | null
          opening_claim_ids?: string[]
          opening_evidence_ids?: string[]
          validation_status: string
        }
        Update: {
          away_body?: string | null
          away_claim_ids?: string[]
          away_evidence_ids?: string[]
          away_heading?: string | null
          away_target_tab?: string | null
          generation_id?: number
          headline?: string
          home_body?: string | null
          home_claim_ids?: string[]
          home_evidence_ids?: string[]
          home_heading?: string | null
          home_target_tab?: string | null
          lead?: string
          locale?: string
          matchup_body?: string | null
          matchup_claim_ids?: string[]
          matchup_evidence_ids?: string[]
          matchup_heading?: string | null
          matchup_target_tab?: string | null
          opening_claim_ids?: string[]
          opening_evidence_ids?: string[]
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_overview_localizations_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "match_overview_generations"
            referencedColumns: ["id"]
          },
        ]
      }
      match_statistics: {
        Row: {
          accurate_crosses_away: number | null
          accurate_crosses_home: number | null
          accurate_passes_away: number | null
          accurate_passes_home: number | null
          accurate_passes_percentage_away: number | null
          accurate_passes_percentage_home: number | null
          attacks_away: number | null
          attacks_home: number | null
          ball_safe_away: number | null
          ball_safe_home: number | null
          big_chances_away: number | null
          big_chances_home: number | null
          big_chances_missed_away: number | null
          big_chances_missed_home: number | null
          corners_away: number | null
          corners_home: number | null
          dangerous_attacks_away: number | null
          dangerous_attacks_home: number | null
          expected_goals_away: number | null
          expected_goals_home: number | null
          expected_goals_on_target_away: number | null
          expected_goals_on_target_home: number | null
          expected_goals_prevented_away: number | null
          expected_goals_prevented_home: number | null
          extra_stats: Json | null
          fixture_id: number
          fouls_away: number | null
          fouls_home: number | null
          interceptions_away: number | null
          interceptions_home: number | null
          last_updated: string | null
          offsides_away: number | null
          offsides_home: number | null
          passes_away: number | null
          passes_home: number | null
          possession_away: number | null
          possession_home: number | null
          red_cards_away: number | null
          red_cards_home: number | null
          saves_away: number | null
          saves_home: number | null
          shooting_performance_away: number | null
          shooting_performance_home: number | null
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
          total_crosses_away: number | null
          total_crosses_home: number | null
          yellow_cards_away: number | null
          yellow_cards_home: number | null
        }
        Insert: {
          accurate_crosses_away?: number | null
          accurate_crosses_home?: number | null
          accurate_passes_away?: number | null
          accurate_passes_home?: number | null
          accurate_passes_percentage_away?: number | null
          accurate_passes_percentage_home?: number | null
          attacks_away?: number | null
          attacks_home?: number | null
          ball_safe_away?: number | null
          ball_safe_home?: number | null
          big_chances_away?: number | null
          big_chances_home?: number | null
          big_chances_missed_away?: number | null
          big_chances_missed_home?: number | null
          corners_away?: number | null
          corners_home?: number | null
          dangerous_attacks_away?: number | null
          dangerous_attacks_home?: number | null
          expected_goals_away?: number | null
          expected_goals_home?: number | null
          expected_goals_on_target_away?: number | null
          expected_goals_on_target_home?: number | null
          expected_goals_prevented_away?: number | null
          expected_goals_prevented_home?: number | null
          extra_stats?: Json | null
          fixture_id: number
          fouls_away?: number | null
          fouls_home?: number | null
          interceptions_away?: number | null
          interceptions_home?: number | null
          last_updated?: string | null
          offsides_away?: number | null
          offsides_home?: number | null
          passes_away?: number | null
          passes_home?: number | null
          possession_away?: number | null
          possession_home?: number | null
          red_cards_away?: number | null
          red_cards_home?: number | null
          saves_away?: number | null
          saves_home?: number | null
          shooting_performance_away?: number | null
          shooting_performance_home?: number | null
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
          total_crosses_away?: number | null
          total_crosses_home?: number | null
          yellow_cards_away?: number | null
          yellow_cards_home?: number | null
        }
        Update: {
          accurate_crosses_away?: number | null
          accurate_crosses_home?: number | null
          accurate_passes_away?: number | null
          accurate_passes_home?: number | null
          accurate_passes_percentage_away?: number | null
          accurate_passes_percentage_home?: number | null
          attacks_away?: number | null
          attacks_home?: number | null
          ball_safe_away?: number | null
          ball_safe_home?: number | null
          big_chances_away?: number | null
          big_chances_home?: number | null
          big_chances_missed_away?: number | null
          big_chances_missed_home?: number | null
          corners_away?: number | null
          corners_home?: number | null
          dangerous_attacks_away?: number | null
          dangerous_attacks_home?: number | null
          expected_goals_away?: number | null
          expected_goals_home?: number | null
          expected_goals_on_target_away?: number | null
          expected_goals_on_target_home?: number | null
          expected_goals_prevented_away?: number | null
          expected_goals_prevented_home?: number | null
          extra_stats?: Json | null
          fixture_id?: number
          fouls_away?: number | null
          fouls_home?: number | null
          interceptions_away?: number | null
          interceptions_home?: number | null
          last_updated?: string | null
          offsides_away?: number | null
          offsides_home?: number | null
          passes_away?: number | null
          passes_home?: number | null
          possession_away?: number | null
          possession_home?: number | null
          red_cards_away?: number | null
          red_cards_home?: number | null
          saves_away?: number | null
          saves_home?: number | null
          shooting_performance_away?: number | null
          shooting_performance_home?: number | null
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
          total_crosses_away?: number | null
          total_crosses_home?: number | null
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
      observability_alerts: {
        Row: {
          component: string
          fingerprint: string
          first_seen: string
          id: number
          last_notified_at: string | null
          last_seen: string
          metric: string | null
          observed_value: string | null
          occurrence_count: number
          payload: Json
          probable_cause: string | null
          ref: string | null
          resolved_at: string | null
          severity: string
          status: string
          suggested_action: string | null
          threshold: string | null
        }
        Insert: {
          component: string
          fingerprint: string
          first_seen?: string
          id?: number
          last_notified_at?: string | null
          last_seen?: string
          metric?: string | null
          observed_value?: string | null
          occurrence_count?: number
          payload?: Json
          probable_cause?: string | null
          ref?: string | null
          resolved_at?: string | null
          severity: string
          status?: string
          suggested_action?: string | null
          threshold?: string | null
        }
        Update: {
          component?: string
          fingerprint?: string
          first_seen?: string
          id?: number
          last_notified_at?: string | null
          last_seen?: string
          metric?: string | null
          observed_value?: string | null
          occurrence_count?: number
          payload?: Json
          probable_cause?: string | null
          ref?: string | null
          resolved_at?: string | null
          severity?: string
          status?: string
          suggested_action?: string | null
          threshold?: string | null
        }
        Relationships: []
      }
      observability_daily_reports: {
        Row: {
          generated_at: string
          id: number
          note: string | null
          report_date: string
          sent_ok: boolean | null
          summary: Json
        }
        Insert: {
          generated_at?: string
          id?: number
          note?: string | null
          report_date: string
          sent_ok?: boolean | null
          summary?: Json
        }
        Update: {
          generated_at?: string
          id?: number
          note?: string | null
          report_date?: string
          sent_ok?: boolean | null
          summary?: Json
        }
        Relationships: []
      }
      observability_health_snapshots: {
        Row: {
          active_fingerprints: string[]
          captured_at: string
          id: number
          metrics: Json
          n8n_http_ok: boolean | null
          note: string | null
          pe_max_id: number | null
          sync_log_max_id: number | null
          worst_severity: string
        }
        Insert: {
          active_fingerprints?: string[]
          captured_at?: string
          id?: number
          metrics?: Json
          n8n_http_ok?: boolean | null
          note?: string | null
          pe_max_id?: number | null
          sync_log_max_id?: number | null
          worst_severity?: string
        }
        Update: {
          active_fingerprints?: string[]
          captured_at?: string
          id?: number
          metrics?: Json
          n8n_http_ok?: boolean | null
          note?: string | null
          pe_max_id?: number | null
          sync_log_max_id?: number | null
          worst_severity?: string
        }
        Relationships: []
      }
      odds_snapshots: {
        Row: {
          book: string | null
          captured_at: string
          direction: string
          entity_id: number
          fixture_id: number
          id: number
          line: number
          market_key: string
          odds_decimal: number
          raw: Json | null
          scope: string
        }
        Insert: {
          book?: string | null
          captured_at?: string
          direction: string
          entity_id: number
          fixture_id: number
          id?: number
          line: number
          market_key: string
          odds_decimal: number
          raw?: Json | null
          scope: string
        }
        Update: {
          book?: string | null
          captured_at?: string
          direction?: string
          entity_id?: number
          fixture_id?: number
          id?: number
          line?: number
          market_key?: string
          odds_decimal?: number
          raw?: Json | null
          scope?: string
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
          accurate_crosses_avg: number | null
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          big_chances_created_avg: number | null
          big_chances_missed_avg: number | null
          blocked_shots_avg: number | null
          captain_avg: number | null
          cleansheets_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dispossessed_avg: number | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          duels_won_percentage_avg: number | null
          expected_assists_avg: number | null
          expected_goals_avg: number | null
          expected_goals_on_target_avg: number | null
          expected_goals_prevented_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          goals_conceded_avg: number | null
          hit_woodwork_avg: number | null
          injuries_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          offsides_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          penalties_missed_avg: number | null
          penalties_saved_avg: number | null
          penalties_scored_avg: number | null
          penalties_taken_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          red_cards_avg: number | null
          saves_avg: number | null
          saves_inside_box_avg: number | null
          season_id: number
          second_yellow_cards_avg: number | null
          shots_blocked_avg: number | null
          shots_blocked_defensive_avg: number | null
          shots_blocked_offensive_avg: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          substitutions_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          through_balls_avg: number | null
          through_balls_won_avg: number | null
          total_accurate_crosses: number | null
          total_accurate_passes: number
          total_aerials: number | null
          total_aerials_lost: number | null
          total_aerials_won: number
          total_assists: number | null
          total_backward_passes: number
          total_ball_recovery: number | null
          total_big_chances_created: number | null
          total_big_chances_missed: number | null
          total_blocked_shots: number
          total_captain: number | null
          total_cleansheets: number | null
          total_clearances: number
          total_crosses: number | null
          total_crosses_avg: number | null
          total_dispossessed: number | null
          total_dribble_attempts: number
          total_dribbled_past: number
          total_duels_avg: number | null
          total_duels_lost: number | null
          total_duels_won: number
          total_expected_assists: number | null
          total_expected_goals: number | null
          total_expected_goals_on_target: number | null
          total_expected_goals_prevented: number | null
          total_fouls: number
          total_fouls_drawn: number
          total_goals: number | null
          total_goals_conceded: number | null
          total_hit_woodwork: number
          total_injuries: number | null
          total_interceptions: number
          total_key_passes: number
          total_long_balls: number
          total_long_balls_won: number
          total_minutes_played: number | null
          total_offsides: number
          total_passes: number
          total_passes_in_final_third: number
          total_penalties_missed: number | null
          total_penalties_saved: number | null
          total_penalties_scored: number | null
          total_penalties_taken: number | null
          total_possession_lost: number
          total_red_cards: number | null
          total_saves: number
          total_saves_inside_box: number | null
          total_second_yellow_cards: number | null
          total_shots_blocked: number
          total_shots_blocked_defensive: number | null
          total_shots_blocked_offensive: number | null
          total_shots_off_target: number
          total_shots_on_target: number
          total_shots_total: number
          total_substitutions: number | null
          total_successful_dribbles: number
          total_tackles: number
          total_tackles_won: number
          total_through_balls: number | null
          total_through_balls_won: number | null
          total_total_duels: number | null
          total_touches: number | null
          total_yellow_cards: number | null
          touches_avg: number | null
          yellow_cards_avg: number | null
        }
        Insert: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number
          total_assists?: number | null
          total_backward_passes?: number
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number
          total_dribbled_past?: number
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number
          total_fouls_drawn?: number
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number
          total_injuries?: number | null
          total_interceptions?: number
          total_key_passes?: number
          total_long_balls?: number
          total_long_balls_won?: number
          total_minutes_played?: number | null
          total_offsides?: number
          total_passes?: number
          total_passes_in_final_third?: number
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number
          total_red_cards?: number | null
          total_saves?: number
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number
          total_shots_on_target?: number
          total_shots_total?: number
          total_substitutions?: number | null
          total_successful_dribbles?: number
          total_tackles?: number
          total_tackles_won?: number
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
        }
        Update: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id?: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number
          total_assists?: number | null
          total_backward_passes?: number
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number
          total_dribbled_past?: number
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number
          total_fouls_drawn?: number
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number
          total_injuries?: number | null
          total_interceptions?: number
          total_key_passes?: number
          total_long_balls?: number
          total_long_balls_won?: number
          total_minutes_played?: number | null
          total_offsides?: number
          total_passes?: number
          total_passes_in_final_third?: number
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number
          total_red_cards?: number | null
          total_saves?: number
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number
          total_shots_on_target?: number
          total_shots_total?: number
          total_substitutions?: number | null
          total_successful_dribbles?: number
          total_tackles?: number
          total_tackles_won?: number
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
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
            referencedRelation: "home_leagues_with_colors"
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
          accurate_crosses_per90: number | null
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          big_chances_created_per90: number | null
          big_chances_missed_per90: number | null
          blocked_shots_per90: number | null
          captain_per90: number | null
          cleansheets_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dispossessed_per90: number | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          duels_won_percentage_per90: number | null
          expected_assists_per90: number | null
          expected_goals_on_target_per90: number | null
          expected_goals_per90: number | null
          expected_goals_prevented_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_conceded_per90: number | null
          goals_per90: number | null
          hit_woodwork_per90: number | null
          injuries_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          offsides_per90: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          penalties_missed_per90: number | null
          penalties_saved_per90: number | null
          penalties_scored_per90: number | null
          penalties_taken_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          red_cards_per90: number | null
          saves_inside_box_per90: number | null
          saves_per90: number | null
          season_id: number
          second_yellow_cards_per90: number | null
          shots_blocked_defensive_per90: number | null
          shots_blocked_offensive_per90: number | null
          shots_blocked_per90: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          substitutions_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          through_balls_per90: number | null
          through_balls_won_per90: number | null
          total_crosses_per90: number | null
          total_duels_per90: number | null
          touches_per90: number | null
          yellow_cards_per90: number | null
        }
        Insert: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Update: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id?: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_away_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          accurate_crosses_avg: number | null
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          big_chances_created_avg: number | null
          big_chances_missed_avg: number | null
          blocked_shots_avg: number | null
          captain_avg: number | null
          cleansheets_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dispossessed_avg: number | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          duels_won_percentage_avg: number | null
          expected_assists_avg: number | null
          expected_goals_avg: number | null
          expected_goals_on_target_avg: number | null
          expected_goals_prevented_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          goals_conceded_avg: number | null
          hit_woodwork_avg: number | null
          injuries_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          offsides_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          penalties_missed_avg: number | null
          penalties_saved_avg: number | null
          penalties_scored_avg: number | null
          penalties_taken_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          red_cards_avg: number | null
          saves_avg: number | null
          saves_inside_box_avg: number | null
          season_id: number
          second_yellow_cards_avg: number | null
          shots_blocked_avg: number | null
          shots_blocked_defensive_avg: number | null
          shots_blocked_offensive_avg: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          substitutions_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          through_balls_avg: number | null
          through_balls_won_avg: number | null
          total_accurate_crosses: number | null
          total_accurate_passes: number | null
          total_aerials: number | null
          total_aerials_lost: number | null
          total_aerials_won: number | null
          total_assists: number | null
          total_backward_passes: number | null
          total_ball_recovery: number | null
          total_big_chances_created: number | null
          total_big_chances_missed: number | null
          total_blocked_shots: number | null
          total_captain: number | null
          total_cleansheets: number | null
          total_clearances: number | null
          total_crosses: number | null
          total_crosses_avg: number | null
          total_dispossessed: number | null
          total_dribble_attempts: number | null
          total_dribbled_past: number | null
          total_duels_avg: number | null
          total_duels_lost: number | null
          total_duels_won: number | null
          total_expected_assists: number | null
          total_expected_goals: number | null
          total_expected_goals_on_target: number | null
          total_expected_goals_prevented: number | null
          total_fouls: number | null
          total_fouls_drawn: number | null
          total_goals: number | null
          total_goals_conceded: number | null
          total_hit_woodwork: number | null
          total_injuries: number | null
          total_interceptions: number | null
          total_key_passes: number | null
          total_long_balls: number | null
          total_long_balls_won: number | null
          total_minutes_played: number | null
          total_offsides: number | null
          total_passes: number | null
          total_passes_in_final_third: number | null
          total_penalties_missed: number | null
          total_penalties_saved: number | null
          total_penalties_scored: number | null
          total_penalties_taken: number | null
          total_possession_lost: number | null
          total_red_cards: number | null
          total_saves: number | null
          total_saves_inside_box: number | null
          total_second_yellow_cards: number | null
          total_shots_blocked: number | null
          total_shots_blocked_defensive: number | null
          total_shots_blocked_offensive: number | null
          total_shots_off_target: number | null
          total_shots_on_target: number | null
          total_shots_total: number | null
          total_substitutions: number | null
          total_successful_dribbles: number | null
          total_tackles: number | null
          total_tackles_won: number | null
          total_through_balls: number | null
          total_through_balls_won: number | null
          total_total_duels: number | null
          total_touches: number | null
          total_yellow_cards: number | null
          touches_avg: number | null
          yellow_cards_avg: number | null
        }
        Insert: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number | null
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number | null
          total_assists?: number | null
          total_backward_passes?: number | null
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number | null
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number | null
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number | null
          total_dribbled_past?: number | null
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number | null
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number | null
          total_fouls_drawn?: number | null
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number | null
          total_injuries?: number | null
          total_interceptions?: number | null
          total_key_passes?: number | null
          total_long_balls?: number | null
          total_long_balls_won?: number | null
          total_minutes_played?: number | null
          total_offsides?: number | null
          total_passes?: number | null
          total_passes_in_final_third?: number | null
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number | null
          total_red_cards?: number | null
          total_saves?: number | null
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number | null
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number | null
          total_shots_on_target?: number | null
          total_shots_total?: number | null
          total_substitutions?: number | null
          total_successful_dribbles?: number | null
          total_tackles?: number | null
          total_tackles_won?: number | null
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
        }
        Update: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id?: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number | null
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number | null
          total_assists?: number | null
          total_backward_passes?: number | null
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number | null
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number | null
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number | null
          total_dribbled_past?: number | null
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number | null
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number | null
          total_fouls_drawn?: number | null
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number | null
          total_injuries?: number | null
          total_interceptions?: number | null
          total_key_passes?: number | null
          total_long_balls?: number | null
          total_long_balls_won?: number | null
          total_minutes_played?: number | null
          total_offsides?: number | null
          total_passes?: number | null
          total_passes_in_final_third?: number | null
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number | null
          total_red_cards?: number | null
          total_saves?: number | null
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number | null
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number | null
          total_shots_on_target?: number | null
          total_shots_total?: number | null
          total_substitutions?: number | null
          total_successful_dribbles?: number | null
          total_tackles?: number | null
          total_tackles_won?: number | null
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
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
            referencedRelation: "home_leagues_with_colors"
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
          accurate_crosses_per90: number | null
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          big_chances_created_per90: number | null
          big_chances_missed_per90: number | null
          blocked_shots_per90: number | null
          captain_per90: number | null
          cleansheets_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dispossessed_per90: number | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          duels_won_percentage_per90: number | null
          expected_assists_per90: number | null
          expected_goals_on_target_per90: number | null
          expected_goals_per90: number | null
          expected_goals_prevented_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_conceded_per90: number | null
          goals_per90: number | null
          hit_woodwork_per90: number | null
          injuries_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          offsides_per90: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          penalties_missed_per90: number | null
          penalties_saved_per90: number | null
          penalties_scored_per90: number | null
          penalties_taken_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          red_cards_per90: number | null
          saves_inside_box_per90: number | null
          saves_per90: number | null
          season_id: number
          second_yellow_cards_per90: number | null
          shots_blocked_defensive_per90: number | null
          shots_blocked_offensive_per90: number | null
          shots_blocked_per90: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          substitutions_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          through_balls_per90: number | null
          through_balls_won_per90: number | null
          total_crosses_per90: number | null
          total_duels_per90: number | null
          touches_per90: number | null
          yellow_cards_per90: number | null
        }
        Insert: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Update: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id?: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_general_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          accurate_crosses_avg: number | null
          accurate_passes_avg: number | null
          accurate_passes_percentage_avg: number | null
          aerials_avg: number | null
          aerials_lost_avg: number | null
          aerials_won_avg: number | null
          aerials_won_percentage_avg: number | null
          assists_avg: number | null
          backward_passes_avg: number | null
          ball_recovery_avg: number | null
          big_chances_created_avg: number | null
          big_chances_missed_avg: number | null
          blocked_shots_avg: number | null
          captain_avg: number | null
          cleansheets_avg: number | null
          clearances_avg: number | null
          created_at: string | null
          dispossessed_avg: number | null
          dribble_attempts_avg: number | null
          dribbled_past_avg: number | null
          duels_lost_avg: number | null
          duels_won_avg: number | null
          duels_won_percentage_avg: number | null
          expected_assists_avg: number | null
          expected_goals_avg: number | null
          expected_goals_on_target_avg: number | null
          expected_goals_prevented_avg: number | null
          fouls_avg: number | null
          fouls_drawn_avg: number | null
          goals_avg: number | null
          goals_conceded_avg: number | null
          hit_woodwork_avg: number | null
          injuries_avg: number | null
          interceptions_avg: number | null
          key_passes_avg: number | null
          last_updated: string | null
          league_id: number
          long_balls_avg: number | null
          long_balls_won_avg: number | null
          long_balls_won_percentage_avg: number | null
          matches_played: number
          minutes_played_avg: number | null
          offsides_avg: number | null
          passes_avg: number | null
          passes_in_final_third_avg: number | null
          penalties_missed_avg: number | null
          penalties_saved_avg: number | null
          penalties_scored_avg: number | null
          penalties_taken_avg: number | null
          player_id: number
          possession_lost_avg: number | null
          rating_avg: number | null
          red_cards_avg: number | null
          saves_avg: number | null
          saves_inside_box_avg: number | null
          season_id: number
          second_yellow_cards_avg: number | null
          shots_blocked_avg: number | null
          shots_blocked_defensive_avg: number | null
          shots_blocked_offensive_avg: number | null
          shots_off_target_avg: number | null
          shots_on_target_avg: number | null
          shots_total_avg: number | null
          substitutions_avg: number | null
          successful_dribbles_avg: number | null
          tackles_avg: number | null
          tackles_won_avg: number | null
          tackles_won_percentage_avg: number | null
          team_id: number
          through_balls_avg: number | null
          through_balls_won_avg: number | null
          total_accurate_crosses: number | null
          total_accurate_passes: number
          total_aerials: number | null
          total_aerials_lost: number | null
          total_aerials_won: number
          total_assists: number | null
          total_backward_passes: number
          total_ball_recovery: number | null
          total_big_chances_created: number | null
          total_big_chances_missed: number | null
          total_blocked_shots: number
          total_captain: number | null
          total_cleansheets: number | null
          total_clearances: number
          total_crosses: number | null
          total_crosses_avg: number | null
          total_dispossessed: number | null
          total_dribble_attempts: number
          total_dribbled_past: number
          total_duels_avg: number | null
          total_duels_lost: number | null
          total_duels_won: number
          total_expected_assists: number | null
          total_expected_goals: number | null
          total_expected_goals_on_target: number | null
          total_expected_goals_prevented: number | null
          total_fouls: number
          total_fouls_drawn: number
          total_goals: number | null
          total_goals_conceded: number | null
          total_hit_woodwork: number
          total_injuries: number | null
          total_interceptions: number
          total_key_passes: number
          total_long_balls: number
          total_long_balls_won: number
          total_minutes_played: number | null
          total_offsides: number
          total_passes: number
          total_passes_in_final_third: number
          total_penalties_missed: number | null
          total_penalties_saved: number | null
          total_penalties_scored: number | null
          total_penalties_taken: number | null
          total_possession_lost: number
          total_red_cards: number | null
          total_saves: number
          total_saves_inside_box: number | null
          total_second_yellow_cards: number | null
          total_shots_blocked: number
          total_shots_blocked_defensive: number | null
          total_shots_blocked_offensive: number | null
          total_shots_off_target: number
          total_shots_on_target: number
          total_shots_total: number
          total_substitutions: number | null
          total_successful_dribbles: number
          total_tackles: number
          total_tackles_won: number
          total_through_balls: number | null
          total_through_balls_won: number | null
          total_total_duels: number | null
          total_touches: number | null
          total_yellow_cards: number | null
          touches_avg: number | null
          yellow_cards_avg: number | null
        }
        Insert: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number
          total_assists?: number | null
          total_backward_passes?: number
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number
          total_dribbled_past?: number
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number
          total_fouls_drawn?: number
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number
          total_injuries?: number | null
          total_interceptions?: number
          total_key_passes?: number
          total_long_balls?: number
          total_long_balls_won?: number
          total_minutes_played?: number | null
          total_offsides?: number
          total_passes?: number
          total_passes_in_final_third?: number
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number
          total_red_cards?: number | null
          total_saves?: number
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number
          total_shots_on_target?: number
          total_shots_total?: number
          total_substitutions?: number | null
          total_successful_dribbles?: number
          total_tackles?: number
          total_tackles_won?: number
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
        }
        Update: {
          accurate_crosses_avg?: number | null
          accurate_passes_avg?: number | null
          accurate_passes_percentage_avg?: number | null
          aerials_avg?: number | null
          aerials_lost_avg?: number | null
          aerials_won_avg?: number | null
          aerials_won_percentage_avg?: number | null
          assists_avg?: number | null
          backward_passes_avg?: number | null
          ball_recovery_avg?: number | null
          big_chances_created_avg?: number | null
          big_chances_missed_avg?: number | null
          blocked_shots_avg?: number | null
          captain_avg?: number | null
          cleansheets_avg?: number | null
          clearances_avg?: number | null
          created_at?: string | null
          dispossessed_avg?: number | null
          dribble_attempts_avg?: number | null
          dribbled_past_avg?: number | null
          duels_lost_avg?: number | null
          duels_won_avg?: number | null
          duels_won_percentage_avg?: number | null
          expected_assists_avg?: number | null
          expected_goals_avg?: number | null
          expected_goals_on_target_avg?: number | null
          expected_goals_prevented_avg?: number | null
          fouls_avg?: number | null
          fouls_drawn_avg?: number | null
          goals_avg?: number | null
          goals_conceded_avg?: number | null
          hit_woodwork_avg?: number | null
          injuries_avg?: number | null
          interceptions_avg?: number | null
          key_passes_avg?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_avg?: number | null
          long_balls_won_avg?: number | null
          long_balls_won_percentage_avg?: number | null
          matches_played?: number
          minutes_played_avg?: number | null
          offsides_avg?: number | null
          passes_avg?: number | null
          passes_in_final_third_avg?: number | null
          penalties_missed_avg?: number | null
          penalties_saved_avg?: number | null
          penalties_scored_avg?: number | null
          penalties_taken_avg?: number | null
          player_id?: number
          possession_lost_avg?: number | null
          rating_avg?: number | null
          red_cards_avg?: number | null
          saves_avg?: number | null
          saves_inside_box_avg?: number | null
          season_id?: number
          second_yellow_cards_avg?: number | null
          shots_blocked_avg?: number | null
          shots_blocked_defensive_avg?: number | null
          shots_blocked_offensive_avg?: number | null
          shots_off_target_avg?: number | null
          shots_on_target_avg?: number | null
          shots_total_avg?: number | null
          substitutions_avg?: number | null
          successful_dribbles_avg?: number | null
          tackles_avg?: number | null
          tackles_won_avg?: number | null
          tackles_won_percentage_avg?: number | null
          team_id?: number
          through_balls_avg?: number | null
          through_balls_won_avg?: number | null
          total_accurate_crosses?: number | null
          total_accurate_passes?: number
          total_aerials?: number | null
          total_aerials_lost?: number | null
          total_aerials_won?: number
          total_assists?: number | null
          total_backward_passes?: number
          total_ball_recovery?: number | null
          total_big_chances_created?: number | null
          total_big_chances_missed?: number | null
          total_blocked_shots?: number
          total_captain?: number | null
          total_cleansheets?: number | null
          total_clearances?: number
          total_crosses?: number | null
          total_crosses_avg?: number | null
          total_dispossessed?: number | null
          total_dribble_attempts?: number
          total_dribbled_past?: number
          total_duels_avg?: number | null
          total_duels_lost?: number | null
          total_duels_won?: number
          total_expected_assists?: number | null
          total_expected_goals?: number | null
          total_expected_goals_on_target?: number | null
          total_expected_goals_prevented?: number | null
          total_fouls?: number
          total_fouls_drawn?: number
          total_goals?: number | null
          total_goals_conceded?: number | null
          total_hit_woodwork?: number
          total_injuries?: number | null
          total_interceptions?: number
          total_key_passes?: number
          total_long_balls?: number
          total_long_balls_won?: number
          total_minutes_played?: number | null
          total_offsides?: number
          total_passes?: number
          total_passes_in_final_third?: number
          total_penalties_missed?: number | null
          total_penalties_saved?: number | null
          total_penalties_scored?: number | null
          total_penalties_taken?: number | null
          total_possession_lost?: number
          total_red_cards?: number | null
          total_saves?: number
          total_saves_inside_box?: number | null
          total_second_yellow_cards?: number | null
          total_shots_blocked?: number
          total_shots_blocked_defensive?: number | null
          total_shots_blocked_offensive?: number | null
          total_shots_off_target?: number
          total_shots_on_target?: number
          total_shots_total?: number
          total_substitutions?: number | null
          total_successful_dribbles?: number
          total_tackles?: number
          total_tackles_won?: number
          total_through_balls?: number | null
          total_through_balls_won?: number | null
          total_total_duels?: number | null
          total_touches?: number | null
          total_yellow_cards?: number | null
          touches_avg?: number | null
          yellow_cards_avg?: number | null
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
            referencedRelation: "home_leagues_with_colors"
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
          accurate_crosses_per90: number | null
          accurate_passes_per90: number | null
          accurate_passes_percentage_per90: number | null
          aerials_lost_per90: number | null
          aerials_per90: number | null
          aerials_won_per90: number | null
          aerials_won_percentage_per90: number | null
          assists_per90: number | null
          backward_passes_per90: number | null
          ball_recovery_per90: number | null
          big_chances_created_per90: number | null
          big_chances_missed_per90: number | null
          blocked_shots_per90: number | null
          captain_per90: number | null
          cleansheets_per90: number | null
          clearances_per90: number | null
          created_at: string | null
          dispossessed_per90: number | null
          dribble_attempts_per90: number | null
          dribbled_past_per90: number | null
          duels_lost_per90: number | null
          duels_won_per90: number | null
          duels_won_percentage_per90: number | null
          expected_assists_per90: number | null
          expected_goals_on_target_per90: number | null
          expected_goals_per90: number | null
          expected_goals_prevented_per90: number | null
          fouls_drawn_per90: number | null
          fouls_per90: number | null
          goals_conceded_per90: number | null
          goals_per90: number | null
          hit_woodwork_per90: number | null
          injuries_per90: number | null
          interceptions_per90: number | null
          key_passes_per90: number | null
          last_updated: string | null
          league_id: number
          long_balls_per90: number | null
          long_balls_won_per90: number | null
          long_balls_won_percentage_per90: number | null
          matches_played: number | null
          minutes_played: number | null
          offsides_per90: number | null
          passes_in_final_third_per90: number | null
          passes_per90: number | null
          penalties_missed_per90: number | null
          penalties_saved_per90: number | null
          penalties_scored_per90: number | null
          penalties_taken_per90: number | null
          player_id: number
          possession_lost_per90: number | null
          rating_per90: number | null
          red_cards_per90: number | null
          saves_inside_box_per90: number | null
          saves_per90: number | null
          season_id: number
          second_yellow_cards_per90: number | null
          shots_blocked_defensive_per90: number | null
          shots_blocked_offensive_per90: number | null
          shots_blocked_per90: number | null
          shots_off_target_per90: number | null
          shots_on_target_per90: number | null
          shots_total_per90: number | null
          substitutions_per90: number | null
          successful_dribbles_per90: number | null
          tackles_per90: number | null
          tackles_won_per90: number | null
          tackles_won_percentage_per90: number | null
          team_id: number
          through_balls_per90: number | null
          through_balls_won_per90: number | null
          total_crosses_per90: number | null
          total_duels_per90: number | null
          touches_per90: number | null
          yellow_cards_per90: number | null
        }
        Insert: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Update: {
          accurate_crosses_per90?: number | null
          accurate_passes_per90?: number | null
          accurate_passes_percentage_per90?: number | null
          aerials_lost_per90?: number | null
          aerials_per90?: number | null
          aerials_won_per90?: number | null
          aerials_won_percentage_per90?: number | null
          assists_per90?: number | null
          backward_passes_per90?: number | null
          ball_recovery_per90?: number | null
          big_chances_created_per90?: number | null
          big_chances_missed_per90?: number | null
          blocked_shots_per90?: number | null
          captain_per90?: number | null
          cleansheets_per90?: number | null
          clearances_per90?: number | null
          created_at?: string | null
          dispossessed_per90?: number | null
          dribble_attempts_per90?: number | null
          dribbled_past_per90?: number | null
          duels_lost_per90?: number | null
          duels_won_per90?: number | null
          duels_won_percentage_per90?: number | null
          expected_assists_per90?: number | null
          expected_goals_on_target_per90?: number | null
          expected_goals_per90?: number | null
          expected_goals_prevented_per90?: number | null
          fouls_drawn_per90?: number | null
          fouls_per90?: number | null
          goals_conceded_per90?: number | null
          goals_per90?: number | null
          hit_woodwork_per90?: number | null
          injuries_per90?: number | null
          interceptions_per90?: number | null
          key_passes_per90?: number | null
          last_updated?: string | null
          league_id?: number
          long_balls_per90?: number | null
          long_balls_won_per90?: number | null
          long_balls_won_percentage_per90?: number | null
          matches_played?: number | null
          minutes_played?: number | null
          offsides_per90?: number | null
          passes_in_final_third_per90?: number | null
          passes_per90?: number | null
          penalties_missed_per90?: number | null
          penalties_saved_per90?: number | null
          penalties_scored_per90?: number | null
          penalties_taken_per90?: number | null
          player_id?: number
          possession_lost_per90?: number | null
          rating_per90?: number | null
          red_cards_per90?: number | null
          saves_inside_box_per90?: number | null
          saves_per90?: number | null
          season_id?: number
          second_yellow_cards_per90?: number | null
          shots_blocked_defensive_per90?: number | null
          shots_blocked_offensive_per90?: number | null
          shots_blocked_per90?: number | null
          shots_off_target_per90?: number | null
          shots_on_target_per90?: number | null
          shots_total_per90?: number | null
          substitutions_per90?: number | null
          successful_dribbles_per90?: number | null
          tackles_per90?: number | null
          tackles_won_per90?: number | null
          tackles_won_percentage_per90?: number | null
          team_id?: number
          through_balls_per90?: number | null
          through_balls_won_per90?: number | null
          total_crosses_per90?: number | null
          total_duels_per90?: number | null
          touches_per90?: number | null
          yellow_cards_per90?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_home_stats_per90_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
      player_stats_match: {
        Row: {
          accurate_crosses: number | null
          accurate_passes: number | null
          accurate_passes_percentage: number | null
          aerials: number | null
          aerials_lost: number | null
          aerials_won: number | null
          aerials_won_percentage: number | null
          assists: number | null
          backward_passes: number | null
          ball_recovery: number | null
          big_chances_created: number | null
          big_chances_missed: number | null
          blocked_shots: number | null
          captain: boolean | null
          cleansheets: number | null
          clearances: number | null
          created_at: string | null
          dispossessed: number | null
          dribble_attempts: number | null
          dribbled_past: number | null
          duels_lost: number | null
          duels_won: number | null
          duels_won_percentage: number | null
          expected_assists: number | null
          expected_goals: number | null
          expected_goals_on_target: number | null
          expected_goals_prevented: number | null
          extra_stats: Json | null
          fixture_id: number
          fouls: number | null
          fouls_drawn: number | null
          goals: number | null
          goals_conceded: number | null
          hit_woodwork: number | null
          injuries: number | null
          interceptions: number | null
          key_passes: number | null
          long_balls: number | null
          long_balls_won: number | null
          long_balls_won_percentage: number | null
          minutes_played: number | null
          offsides: number | null
          passes: number | null
          passes_in_final_third: number | null
          penalties_missed: number | null
          penalties_saved: number | null
          penalties_scored: number | null
          penalties_taken: number | null
          player_id: number
          player_team_id: number | null
          possession_lost: number | null
          rating: number | null
          red_cards: number | null
          saves: number | null
          saves_inside_box: number | null
          second_yellow_cards: number | null
          shots_blocked: number | null
          shots_blocked_defensive: number | null
          shots_blocked_offensive: number | null
          shots_off_target: number | null
          shots_on_target: number | null
          shots_total: number | null
          substitutions: number | null
          successful_dribbles: number | null
          tackles: number | null
          tackles_won: number | null
          tackles_won_percentage: number | null
          through_balls: number | null
          through_balls_won: number | null
          total_crosses: number | null
          total_duels: number | null
          touches: number | null
          updated_at: string | null
          yellow_cards: number | null
        }
        Insert: {
          accurate_crosses?: number | null
          accurate_passes?: number | null
          accurate_passes_percentage?: number | null
          aerials?: number | null
          aerials_lost?: number | null
          aerials_won?: number | null
          aerials_won_percentage?: number | null
          assists?: number | null
          backward_passes?: number | null
          ball_recovery?: number | null
          big_chances_created?: number | null
          big_chances_missed?: number | null
          blocked_shots?: number | null
          captain?: boolean | null
          cleansheets?: number | null
          clearances?: number | null
          created_at?: string | null
          dispossessed?: number | null
          dribble_attempts?: number | null
          dribbled_past?: number | null
          duels_lost?: number | null
          duels_won?: number | null
          duels_won_percentage?: number | null
          expected_assists?: number | null
          expected_goals?: number | null
          expected_goals_on_target?: number | null
          expected_goals_prevented?: number | null
          extra_stats?: Json | null
          fixture_id: number
          fouls?: number | null
          fouls_drawn?: number | null
          goals?: number | null
          goals_conceded?: number | null
          hit_woodwork?: number | null
          injuries?: number | null
          interceptions?: number | null
          key_passes?: number | null
          long_balls?: number | null
          long_balls_won?: number | null
          long_balls_won_percentage?: number | null
          minutes_played?: number | null
          offsides?: number | null
          passes?: number | null
          passes_in_final_third?: number | null
          penalties_missed?: number | null
          penalties_saved?: number | null
          penalties_scored?: number | null
          penalties_taken?: number | null
          player_id: number
          player_team_id?: number | null
          possession_lost?: number | null
          rating?: number | null
          red_cards?: number | null
          saves?: number | null
          saves_inside_box?: number | null
          second_yellow_cards?: number | null
          shots_blocked?: number | null
          shots_blocked_defensive?: number | null
          shots_blocked_offensive?: number | null
          shots_off_target?: number | null
          shots_on_target?: number | null
          shots_total?: number | null
          substitutions?: number | null
          successful_dribbles?: number | null
          tackles?: number | null
          tackles_won?: number | null
          tackles_won_percentage?: number | null
          through_balls?: number | null
          through_balls_won?: number | null
          total_crosses?: number | null
          total_duels?: number | null
          touches?: number | null
          updated_at?: string | null
          yellow_cards?: number | null
        }
        Update: {
          accurate_crosses?: number | null
          accurate_passes?: number | null
          accurate_passes_percentage?: number | null
          aerials?: number | null
          aerials_lost?: number | null
          aerials_won?: number | null
          aerials_won_percentage?: number | null
          assists?: number | null
          backward_passes?: number | null
          ball_recovery?: number | null
          big_chances_created?: number | null
          big_chances_missed?: number | null
          blocked_shots?: number | null
          captain?: boolean | null
          cleansheets?: number | null
          clearances?: number | null
          created_at?: string | null
          dispossessed?: number | null
          dribble_attempts?: number | null
          dribbled_past?: number | null
          duels_lost?: number | null
          duels_won?: number | null
          duels_won_percentage?: number | null
          expected_assists?: number | null
          expected_goals?: number | null
          expected_goals_on_target?: number | null
          expected_goals_prevented?: number | null
          extra_stats?: Json | null
          fixture_id?: number
          fouls?: number | null
          fouls_drawn?: number | null
          goals?: number | null
          goals_conceded?: number | null
          hit_woodwork?: number | null
          injuries?: number | null
          interceptions?: number | null
          key_passes?: number | null
          long_balls?: number | null
          long_balls_won?: number | null
          long_balls_won_percentage?: number | null
          minutes_played?: number | null
          offsides?: number | null
          passes?: number | null
          passes_in_final_third?: number | null
          penalties_missed?: number | null
          penalties_saved?: number | null
          penalties_scored?: number | null
          penalties_taken?: number | null
          player_id?: number
          player_team_id?: number | null
          possession_lost?: number | null
          rating?: number | null
          red_cards?: number | null
          saves?: number | null
          saves_inside_box?: number | null
          second_yellow_cards?: number | null
          shots_blocked?: number | null
          shots_blocked_defensive?: number | null
          shots_blocked_offensive?: number | null
          shots_off_target?: number | null
          shots_on_target?: number | null
          shots_total?: number | null
          substitutions?: number | null
          successful_dribbles?: number | null
          tackles?: number | null
          tackles_won?: number | null
          tackles_won_percentage?: number | null
          through_balls?: number | null
          through_balls_won?: number | null
          total_crosses?: number | null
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
            foreignKeyName: "players_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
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
      prediction_ai: {
        Row: {
          calibration_applied: boolean | null
          calibration_reliability_effective: number | null
          calibration_sample_size: number | null
          calibration_source: string | null
          confidence_score: number | null
          edge: number | null
          expected_value: number | null
          fixture_id: number
          handicap: number | null
          id: number
          implied_probability: number | null
          is_playable: boolean
          is_winning: string | null
          lambda_away: number | null
          lambda_home: number | null
          lambda_total: number | null
          league_id: number
          market_id: number
          market_key: string
          market_status: string | null
          model_probability_cal: number | null
          model_probability_raw: number | null
          odd: number
          odd_id: number | null
          prediction_key: string | null
          selection_key: string
          settled_at: string | null
          suggested_stake: number | null
          total: number | null
          updated_at: string
        }
        Insert: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id: number
          handicap?: number | null
          id?: never
          implied_probability?: number | null
          is_playable?: boolean
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id: number
          market_id: number
          market_key: string
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd: number
          odd_id?: number | null
          prediction_key?: string | null
          selection_key: string
          settled_at?: string | null
          suggested_stake?: number | null
          total?: number | null
          updated_at?: string
        }
        Update: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number
          handicap?: number | null
          id?: never
          implied_probability?: number | null
          is_playable?: boolean
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number
          market_id?: number
          market_key?: string
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number
          odd_id?: number | null
          prediction_key?: string | null
          selection_key?: string
          settled_at?: string | null
          suggested_stake?: number | null
          total?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prediction_ai_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_ai_calibration_links: {
        Row: {
          basis_at: string
          calibration_run_id: number
          link_source: string
          linked_at: string
          prediction_ai_id: number
        }
        Insert: {
          basis_at: string
          calibration_run_id: number
          link_source?: string
          linked_at?: string
          prediction_ai_id: number
        }
        Update: {
          basis_at?: string
          calibration_run_id?: number
          link_source?: string
          linked_at?: string
          prediction_ai_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "prediction_ai_calibration_links_calibration_run_id_fkey"
            columns: ["calibration_run_id"]
            isOneToOne: false
            referencedRelation: "prediction_calibration_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_calibration_links_prediction_ai_id_fkey"
            columns: ["prediction_ai_id"]
            isOneToOne: true
            referencedRelation: "prediction_ai"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_calibration_links_prediction_ai_id_fkey"
            columns: ["prediction_ai_id"]
            isOneToOne: true
            referencedRelation: "vw_value_bets_playable"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_calibration_links_prediction_ai_id_fkey"
            columns: ["prediction_ai_id"]
            isOneToOne: true
            referencedRelation: "vw_value_bets_staked"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_calibration_links_prediction_ai_id_fkey"
            columns: ["prediction_ai_id"]
            isOneToOne: true
            referencedRelation: "vw_value_bets_vs_consensus"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_ai_sniper: {
        Row: {
          calibration_applied: boolean | null
          calibration_reliability_effective: number | null
          calibration_sample_size: number | null
          calibration_source: string | null
          confidence_score: number | null
          created_at: string
          edge: number | null
          expected_value: number | null
          fixture_id: number | null
          handicap: string | null
          id: number
          implied_probability: number | null
          is_winning: string | null
          lambda_away: number | null
          lambda_home: number | null
          lambda_total: number | null
          league_id: number | null
          market_id: number | null
          market_key: string
          model_probability_cal: number | null
          model_probability_raw: number | null
          odd: number
          odd_id: number | null
          prediction_ai_id: number | null
          prediction_key: string
          selection_key: string | null
          settled_at: string | null
          sniper_profile: string
          sniper_reason: Json | null
          total: number | null
          updated_at: string
        }
        Insert: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          created_at?: string
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: string | null
          id?: number
          implied_probability?: number | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key: string
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd: number
          odd_id?: number | null
          prediction_ai_id?: number | null
          prediction_key: string
          selection_key?: string | null
          settled_at?: string | null
          sniper_profile?: string
          sniper_reason?: Json | null
          total?: number | null
          updated_at?: string
        }
        Update: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          created_at?: string
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: string | null
          id?: number
          implied_probability?: number | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key?: string
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number
          odd_id?: number | null
          prediction_ai_id?: number | null
          prediction_key?: string
          selection_key?: string | null
          settled_at?: string | null
          sniper_profile?: string
          sniper_reason?: Json | null
          total?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      prediction_ai_sync_log: {
        Row: {
          emission_id: number | null
          fired_at: string
          fixture_id: number | null
          id: number
          market_key: string | null
          odd_id: number | null
          prediction_ai_sniper_updated: number
          prediction_ai_updated: number
          prediction_key: string | null
          selection_key: string | null
          settlement_status: string | null
        }
        Insert: {
          emission_id?: number | null
          fired_at?: string
          fixture_id?: number | null
          id?: number
          market_key?: string | null
          odd_id?: number | null
          prediction_ai_sniper_updated?: number
          prediction_ai_updated?: number
          prediction_key?: string | null
          selection_key?: string | null
          settlement_status?: string | null
        }
        Update: {
          emission_id?: number | null
          fired_at?: string
          fixture_id?: number | null
          id?: number
          market_key?: string | null
          odd_id?: number | null
          prediction_ai_sniper_updated?: number
          prediction_ai_updated?: number
          prediction_key?: string | null
          selection_key?: string | null
          settlement_status?: string | null
        }
        Relationships: []
      }
      prediction_calibration_buckets: {
        Row: {
          actual_win_rate: number | null
          avg_predicted_prob: number | null
          balance_ratio: number | null
          bucket_scope: string
          calibration_factor: number | null
          calibration_run_id: number | null
          id: number
          is_default: boolean
          losses: number
          market_key: string
          prob_bucket_high: number
          prob_bucket_low: number
          sample_size: number
          selection_key: string | null
          updated_at: string
          wins: number
        }
        Insert: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          balance_ratio?: number | null
          bucket_scope?: string
          calibration_factor?: number | null
          calibration_run_id?: number | null
          id?: number
          is_default?: boolean
          losses?: number
          market_key: string
          prob_bucket_high: number
          prob_bucket_low: number
          sample_size?: number
          selection_key?: string | null
          updated_at?: string
          wins?: number
        }
        Update: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          balance_ratio?: number | null
          bucket_scope?: string
          calibration_factor?: number | null
          calibration_run_id?: number | null
          id?: number
          is_default?: boolean
          losses?: number
          market_key?: string
          prob_bucket_high?: number
          prob_bucket_low?: number
          sample_size?: number
          selection_key?: string | null
          updated_at?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "prediction_calibration_buckets_run_fk"
            columns: ["calibration_run_id"]
            isOneToOne: false
            referencedRelation: "prediction_calibration_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_calibration_buckets_backup_20260326: {
        Row: {
          actual_win_rate: number | null
          avg_predicted_prob: number | null
          calibration_factor: number | null
          id: number | null
          is_default: boolean | null
          market_key: string | null
          prob_bucket_high: number | null
          prob_bucket_low: number | null
          sample_size: number | null
          selection_key: string | null
          updated_at: string | null
        }
        Insert: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          calibration_factor?: number | null
          id?: number | null
          is_default?: boolean | null
          market_key?: string | null
          prob_bucket_high?: number | null
          prob_bucket_low?: number | null
          sample_size?: number | null
          selection_key?: string | null
          updated_at?: string | null
        }
        Update: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          calibration_factor?: number | null
          id?: number | null
          is_default?: boolean | null
          market_key?: string | null
          prob_bucket_high?: number | null
          prob_bucket_low?: number | null
          sample_size?: number | null
          selection_key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      prediction_calibration_buckets_backup_20260411: {
        Row: {
          actual_win_rate: number | null
          avg_predicted_prob: number | null
          calibration_factor: number | null
          calibration_run_id: number | null
          id: number | null
          is_default: boolean | null
          market_key: string | null
          prob_bucket_high: number | null
          prob_bucket_low: number | null
          sample_size: number | null
          selection_key: string | null
          updated_at: string | null
        }
        Insert: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          calibration_factor?: number | null
          calibration_run_id?: number | null
          id?: number | null
          is_default?: boolean | null
          market_key?: string | null
          prob_bucket_high?: number | null
          prob_bucket_low?: number | null
          sample_size?: number | null
          selection_key?: string | null
          updated_at?: string | null
        }
        Update: {
          actual_win_rate?: number | null
          avg_predicted_prob?: number | null
          calibration_factor?: number | null
          calibration_run_id?: number | null
          id?: number | null
          is_default?: boolean | null
          market_key?: string | null
          prob_bucket_high?: number | null
          prob_bucket_low?: number | null
          sample_size?: number | null
          selection_key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      prediction_calibration_runs: {
        Row: {
          activated_at: string | null
          bucket_width: number
          created_at: string
          id: number
          lookback_days: number | null
          min_bucket_sample: number
          notes: string | null
          raw_model_version: string
          source_rows: number
          status: string
        }
        Insert: {
          activated_at?: string | null
          bucket_width?: number
          created_at?: string
          id?: never
          lookback_days?: number | null
          min_bucket_sample?: number
          notes?: string | null
          raw_model_version: string
          source_rows?: number
          status?: string
        }
        Update: {
          activated_at?: string | null
          bucket_width?: number
          created_at?: string
          id?: never
          lookback_days?: number | null
          min_bucket_sample?: number
          notes?: string | null
          raw_model_version?: string
          source_rows?: number
          status?: string
        }
        Relationships: []
      }
      prediction_calibrators: {
        Row: {
          brier_after: number | null
          brier_before: number | null
          created_at: string
          id: number
          kind: string
          market_key: string
          model: Json
          sample_size: number
          scope: string
          trained_from: string
          trained_to: string
        }
        Insert: {
          brier_after?: number | null
          brier_before?: number | null
          created_at?: string
          id?: number
          kind: string
          market_key: string
          model: Json
          sample_size: number
          scope: string
          trained_from: string
          trained_to: string
        }
        Update: {
          brier_after?: number | null
          brier_before?: number | null
          created_at?: string
          id?: number
          kind?: string
          market_key?: string
          model?: Json
          sample_size?: number
          scope?: string
          trained_from?: string
          trained_to?: string
        }
        Relationships: []
      }
      prediction_emissions: {
        Row: {
          actual_label: string | null
          actual_value: number | null
          bet_score: number | null
          bookmaker_id: number | null
          bookmaker_id_at_emit: number | null
          calibration_applied: boolean
          calibration_bucket_center: number | null
          calibration_bucket_distance: number | null
          calibration_factor: number | null
          calibration_guard_passed: boolean | null
          calibration_losses: number | null
          calibration_metadata_exists: boolean
          calibration_penalty_factor: number | null
          calibration_prob_delta: number | null
          calibration_reason: string | null
          calibration_reliability_effective: number | null
          calibration_reliability_raw: number | null
          calibration_run_id_used: number | null
          calibration_sample_size: number
          calibration_shift_logit: number | null
          calibration_source: string | null
          calibration_weight_effective: number | null
          calibration_wins: number | null
          calibrator_id: number | null
          card_id: string
          closing_captured_at: string | null
          closing_minutes_to_kickoff: number | null
          closing_odd_id: number | null
          closing_source_updated_at: string | null
          closing_status: string | null
          clv_implied_prob_abs: number | null
          clv_implied_prob_rel_pct: number | null
          clv_odds_abs: number | null
          clv_odds_pct: number | null
          confidence: number | null
          correlation_family: string | null
          direction: string
          edge: number | null
          edge_novig: number | null
          emitted_at: string
          emitted_at_first: string | null
          entity_id: number | null
          expected: number | null
          expected_value: number | null
          fair_prob_novig: number | null
          fixture_id: number
          handicap: number | null
          has_calibration: boolean
          id: number
          implied_prob_at_emit: number | null
          implied_probability: number | null
          implied_probability_closing: number | null
          lambda_away: number | null
          lambda_home: number | null
          lambda_total: number | null
          last_updated: string
          league_id: number | null
          line: number | null
          line_key: string | null
          market_family: string | null
          market_id: number | null
          market_key: string
          market_overround: number | null
          meta: Json | null
          minutes_to_kickoff_at_emit: number | null
          odd_id: number
          odd_id_at_emit: number | null
          odds_at_emit: number | null
          odds_closing: number | null
          odds_decimal: number | null
          prediction_key: string
          prob: number
          prob_cal: number | null
          prob_raw: number | null
          probability_source: string | null
          quality_class: string | null
          raw_model_version: string | null
          scope: string
          selection_key: string | null
          selection_label: string | null
          settled_at: string | null
          settlement_result: string | null
          settlement_status: string
          side: string | null
          team_id: number | null
          total: number | null
          used_lambda: number | null
        }
        Insert: {
          actual_label?: string | null
          actual_value?: number | null
          bet_score?: number | null
          bookmaker_id?: number | null
          bookmaker_id_at_emit?: number | null
          calibration_applied?: boolean
          calibration_bucket_center?: number | null
          calibration_bucket_distance?: number | null
          calibration_factor?: number | null
          calibration_guard_passed?: boolean | null
          calibration_losses?: number | null
          calibration_metadata_exists?: boolean
          calibration_penalty_factor?: number | null
          calibration_prob_delta?: number | null
          calibration_reason?: string | null
          calibration_reliability_effective?: number | null
          calibration_reliability_raw?: number | null
          calibration_run_id_used?: number | null
          calibration_sample_size?: number
          calibration_shift_logit?: number | null
          calibration_source?: string | null
          calibration_weight_effective?: number | null
          calibration_wins?: number | null
          calibrator_id?: number | null
          card_id: string
          closing_captured_at?: string | null
          closing_minutes_to_kickoff?: number | null
          closing_odd_id?: number | null
          closing_source_updated_at?: string | null
          closing_status?: string | null
          clv_implied_prob_abs?: number | null
          clv_implied_prob_rel_pct?: number | null
          clv_odds_abs?: number | null
          clv_odds_pct?: number | null
          confidence?: number | null
          correlation_family?: string | null
          direction: string
          edge?: number | null
          edge_novig?: number | null
          emitted_at?: string
          emitted_at_first?: string | null
          entity_id?: number | null
          expected?: number | null
          expected_value?: number | null
          fair_prob_novig?: number | null
          fixture_id: number
          handicap?: number | null
          has_calibration?: boolean
          id?: number
          implied_prob_at_emit?: number | null
          implied_probability?: number | null
          implied_probability_closing?: number | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          last_updated?: string
          league_id?: number | null
          line?: number | null
          line_key?: string | null
          market_family?: string | null
          market_id?: number | null
          market_key: string
          market_overround?: number | null
          meta?: Json | null
          minutes_to_kickoff_at_emit?: number | null
          odd_id: number
          odd_id_at_emit?: number | null
          odds_at_emit?: number | null
          odds_closing?: number | null
          odds_decimal?: number | null
          prediction_key: string
          prob: number
          prob_cal?: number | null
          prob_raw?: number | null
          probability_source?: string | null
          quality_class?: string | null
          raw_model_version?: string | null
          scope: string
          selection_key?: string | null
          selection_label?: string | null
          settled_at?: string | null
          settlement_result?: string | null
          settlement_status?: string
          side?: string | null
          team_id?: number | null
          total?: number | null
          used_lambda?: number | null
        }
        Update: {
          actual_label?: string | null
          actual_value?: number | null
          bet_score?: number | null
          bookmaker_id?: number | null
          bookmaker_id_at_emit?: number | null
          calibration_applied?: boolean
          calibration_bucket_center?: number | null
          calibration_bucket_distance?: number | null
          calibration_factor?: number | null
          calibration_guard_passed?: boolean | null
          calibration_losses?: number | null
          calibration_metadata_exists?: boolean
          calibration_penalty_factor?: number | null
          calibration_prob_delta?: number | null
          calibration_reason?: string | null
          calibration_reliability_effective?: number | null
          calibration_reliability_raw?: number | null
          calibration_run_id_used?: number | null
          calibration_sample_size?: number
          calibration_shift_logit?: number | null
          calibration_source?: string | null
          calibration_weight_effective?: number | null
          calibration_wins?: number | null
          calibrator_id?: number | null
          card_id?: string
          closing_captured_at?: string | null
          closing_minutes_to_kickoff?: number | null
          closing_odd_id?: number | null
          closing_source_updated_at?: string | null
          closing_status?: string | null
          clv_implied_prob_abs?: number | null
          clv_implied_prob_rel_pct?: number | null
          clv_odds_abs?: number | null
          clv_odds_pct?: number | null
          confidence?: number | null
          correlation_family?: string | null
          direction?: string
          edge?: number | null
          edge_novig?: number | null
          emitted_at?: string
          emitted_at_first?: string | null
          entity_id?: number | null
          expected?: number | null
          expected_value?: number | null
          fair_prob_novig?: number | null
          fixture_id?: number
          handicap?: number | null
          has_calibration?: boolean
          id?: number
          implied_prob_at_emit?: number | null
          implied_probability?: number | null
          implied_probability_closing?: number | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          last_updated?: string
          league_id?: number | null
          line?: number | null
          line_key?: string | null
          market_family?: string | null
          market_id?: number | null
          market_key?: string
          market_overround?: number | null
          meta?: Json | null
          minutes_to_kickoff_at_emit?: number | null
          odd_id?: number
          odd_id_at_emit?: number | null
          odds_at_emit?: number | null
          odds_closing?: number | null
          odds_decimal?: number | null
          prediction_key?: string
          prob?: number
          prob_cal?: number | null
          prob_raw?: number | null
          probability_source?: string | null
          quality_class?: string | null
          raw_model_version?: string | null
          scope?: string
          selection_key?: string | null
          selection_label?: string | null
          settled_at?: string | null
          settlement_result?: string | null
          settlement_status?: string
          side?: string | null
          team_id?: number | null
          total?: number | null
          used_lambda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_emissions_calibration_run_fk"
            columns: ["calibration_run_id_used"]
            isOneToOne: false
            referencedRelation: "prediction_calibration_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_emissions_fixture_fk"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_emissions_market_fk"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_settlements: {
        Row: {
          away_ht_score: number | null
          away_score: number | null
          emission_id: number
          fixture_id: number
          home_ht_score: number | null
          home_score: number | null
          id: number
          line: number | null
          market_key: string | null
          meta: Json
          odds_decimal: number | null
          outcome: string
          prob_cal: number | null
          prob_raw: number | null
          profit_per_unit: number | null
          scope: string | null
          selection_key: string | null
          settled_at: string
          settled_value: number | null
          side: string | null
          updated_at: string
        }
        Insert: {
          away_ht_score?: number | null
          away_score?: number | null
          emission_id: number
          fixture_id: number
          home_ht_score?: number | null
          home_score?: number | null
          id?: number
          line?: number | null
          market_key?: string | null
          meta?: Json
          odds_decimal?: number | null
          outcome: string
          prob_cal?: number | null
          prob_raw?: number | null
          profit_per_unit?: number | null
          scope?: string | null
          selection_key?: string | null
          settled_at?: string
          settled_value?: number | null
          side?: string | null
          updated_at?: string
        }
        Update: {
          away_ht_score?: number | null
          away_score?: number | null
          emission_id?: number
          fixture_id?: number
          home_ht_score?: number | null
          home_score?: number | null
          id?: number
          line?: number | null
          market_key?: string | null
          meta?: Json
          odds_decimal?: number | null
          outcome?: string
          prob_cal?: number | null
          prob_raw?: number | null
          profit_per_unit?: number | null
          scope?: string | null
          selection_key?: string | null
          settled_at?: string
          settled_value?: number | null
          side?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prediction_settlements_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_odds: {
        Row: {
          american: number | null
          bookmaker_id: number
          dp3: number | null
          fixture_id: number
          fractional: string | null
          handicap: number | null
          id: number
          label: string | null
          last_updated: string
          latest_bookmaker_update: string | null
          league_id: number | null
          market_description: string | null
          market_id: number
          name: string | null
          participants: string | null
          probability: string | null
          sort_order: number | null
          source_created_at: string | null
          source_updated_at: string | null
          stopped: boolean
          total: number | null
          value: number | null
          winning: boolean | null
        }
        Insert: {
          american?: number | null
          bookmaker_id: number
          dp3?: number | null
          fixture_id: number
          fractional?: string | null
          handicap?: number | null
          id: number
          label?: string | null
          last_updated?: string
          latest_bookmaker_update?: string | null
          league_id?: number | null
          market_description?: string | null
          market_id: number
          name?: string | null
          participants?: string | null
          probability?: string | null
          sort_order?: number | null
          source_created_at?: string | null
          source_updated_at?: string | null
          stopped?: boolean
          total?: number | null
          value?: number | null
          winning?: boolean | null
        }
        Update: {
          american?: number | null
          bookmaker_id?: number
          dp3?: number | null
          fixture_id?: number
          fractional?: string | null
          handicap?: number | null
          id?: number
          label?: string | null
          last_updated?: string
          latest_bookmaker_update?: string | null
          league_id?: number | null
          market_description?: string | null
          market_id?: number
          name?: string | null
          participants?: string | null
          probability?: string | null
          sort_order?: number | null
          source_created_at?: string | null
          source_updated_at?: string | null
          stopped?: boolean
          total?: number | null
          value?: number | null
          winning?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "premium_odds_bookmaker_fkey"
            columns: ["bookmaker_id"]
            isOneToOne: false
            referencedRelation: "bookmakers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_odds_fixture_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_odds_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_odds_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_odds_market_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      processed_fixtures: {
        Row: {
          attempt_count: number
          closed_at: string | null
          first_attempt_at: string | null
          fixture_id: number
          has_events: boolean | null
          has_lineups: boolean | null
          has_match_statistics: boolean | null
          has_player_stats: boolean | null
          last_attempt_at: string | null
          last_error: string | null
          next_retry_at: string | null
          processed_at: string | null
          status: string | null
          workflow_name: string | null
        }
        Insert: {
          attempt_count?: number
          closed_at?: string | null
          first_attempt_at?: string | null
          fixture_id: number
          has_events?: boolean | null
          has_lineups?: boolean | null
          has_match_statistics?: boolean | null
          has_player_stats?: boolean | null
          last_attempt_at?: string | null
          last_error?: string | null
          next_retry_at?: string | null
          processed_at?: string | null
          status?: string | null
          workflow_name?: string | null
        }
        Update: {
          attempt_count?: number
          closed_at?: string | null
          first_attempt_at?: string | null
          fixture_id?: number
          has_events?: boolean | null
          has_lineups?: boolean | null
          has_match_statistics?: boolean | null
          has_player_stats?: boolean | null
          last_attempt_at?: string | null
          last_error?: string | null
          next_retry_at?: string | null
          processed_at?: string | null
          status?: string | null
          workflow_name?: string | null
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
            foreignKeyName: "profiles_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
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
          league_id: number
          matches_count: number
          referee_id: number
          season_id: number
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
          league_id: number
          matches_count?: number
          referee_id: number
          season_id: number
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
          league_id?: number
          matches_count?: number
          referee_id?: number
          season_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_referee_statistics_league"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_referee_statistics_league"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_referee_statistics_referee"
            columns: ["referee_id"]
            isOneToOne: false
            referencedRelation: "referees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referee_statistics_season_fk"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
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
          league_id: number
          matches_away: number
          matches_count: number
          matches_home: number
          referee_id: number
          season_id: number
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
          league_id: number
          matches_away?: number
          matches_count?: number
          matches_home?: number
          referee_id: number
          season_id: number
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
          league_id?: number
          matches_away?: number
          matches_count?: number
          matches_home?: number
          referee_id?: number
          season_id?: number
          team_id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_referee_team_statistics_league"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_referee_team_statistics_league"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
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
          {
            foreignKeyName: "referee_team_statistics_season_fk"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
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
          {
            foreignKeyName: "referees_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasons_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      shotmap_import_runs: {
        Row: {
          finished_at: string | null
          fixtures_failed: number
          fixtures_ok: number
          fixtures_skipped: number
          fixtures_total: number
          id: number
          meta: Json
          mode: string
          notes: string | null
          provider: string
          shots_inserted: number
          shots_staged: number
          shots_updated: number
          started_at: string
          status: string
        }
        Insert: {
          finished_at?: string | null
          fixtures_failed?: number
          fixtures_ok?: number
          fixtures_skipped?: number
          fixtures_total?: number
          id?: number
          meta?: Json
          mode: string
          notes?: string | null
          provider?: string
          shots_inserted?: number
          shots_staged?: number
          shots_updated?: number
          started_at?: string
          status?: string
        }
        Update: {
          finished_at?: string | null
          fixtures_failed?: number
          fixtures_ok?: number
          fixtures_skipped?: number
          fixtures_total?: number
          id?: number
          meta?: Json
          mode?: string
          notes?: string | null
          provider?: string
          shots_inserted?: number
          shots_staged?: number
          shots_updated?: number
          started_at?: string
          status?: string
        }
        Relationships: []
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
      sofascore_matchup_mapping: {
        Row: {
          confidence: number | null
          created_at: string
          custom_id: string
          first_seen_event_id: number | null
          first_seen_fixture_id: number | null
          full_slug: string
          key_type: string
          key_value: string
          last_seen_event_id: number | null
          last_seen_fixture_id: number | null
          league_id: number | null
          local_team_high: number | null
          local_team_low: number | null
          season_id: number | null
          slug_base: string | null
          sofascore_team_high: number | null
          sofascore_team_low: number | null
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          custom_id: string
          first_seen_event_id?: number | null
          first_seen_fixture_id?: number | null
          full_slug: string
          key_type: string
          key_value: string
          last_seen_event_id?: number | null
          last_seen_fixture_id?: number | null
          league_id?: number | null
          local_team_high?: number | null
          local_team_low?: number | null
          season_id?: number | null
          slug_base?: string | null
          sofascore_team_high?: number | null
          sofascore_team_low?: number | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          custom_id?: string
          first_seen_event_id?: number | null
          first_seen_fixture_id?: number | null
          full_slug?: string
          key_type?: string
          key_value?: string
          last_seen_event_id?: number | null
          last_seen_fixture_id?: number | null
          league_id?: number | null
          local_team_high?: number | null
          local_team_low?: number | null
          season_id?: number | null
          slug_base?: string | null
          sofascore_team_high?: number | null
          sofascore_team_low?: number | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sofascore_player_mapping: {
        Row: {
          confidence: number | null
          first_seen_at: string
          last_seen_at: string
          league_id: number
          local_player_id: number
          local_player_name: string | null
          local_team_id: number | null
          match_method: string | null
          raw_player: Json | null
          season_id: number
          sofascore_jersey_number: string | null
          sofascore_player_id: number
          sofascore_player_name: string | null
          sofascore_player_slug: string | null
          sofascore_position: string | null
          sofascore_short_name: string | null
          sofascore_team_id: number | null
          source_event_id: number | null
          source_fixture_id: number | null
          status: string
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          first_seen_at?: string
          last_seen_at?: string
          league_id: number
          local_player_id: number
          local_player_name?: string | null
          local_team_id?: number | null
          match_method?: string | null
          raw_player?: Json | null
          season_id: number
          sofascore_jersey_number?: string | null
          sofascore_player_id: number
          sofascore_player_name?: string | null
          sofascore_player_slug?: string | null
          sofascore_position?: string | null
          sofascore_short_name?: string | null
          sofascore_team_id?: number | null
          source_event_id?: number | null
          source_fixture_id?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          first_seen_at?: string
          last_seen_at?: string
          league_id?: number
          local_player_id?: number
          local_player_name?: string | null
          local_team_id?: number | null
          match_method?: string | null
          raw_player?: Json | null
          season_id?: number
          sofascore_jersey_number?: string | null
          sofascore_player_id?: number
          sofascore_player_name?: string | null
          sofascore_player_slug?: string | null
          sofascore_position?: string | null
          sofascore_short_name?: string | null
          sofascore_team_id?: number | null
          source_event_id?: number | null
          source_fixture_id?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sofascore_shots_staging: {
        Row: {
          added_time: number | null
          body_part: string | null
          created_at: string | null
          first_seen_at: string
          goalmouthcoordinates_x: number | null
          goalmouthcoordinates_y: number | null
          goalmouthcoordinates_z: number | null
          import_run_id: number | null
          internal_fixture_id: number
          internal_player_id: number | null
          internal_team_id: number | null
          is_goal: boolean | null
          last_seen_at: string
          mapping_status: string | null
          minute: number | null
          payload_hash: string | null
          playercoordinates_x: number | null
          playercoordinates_y: number | null
          raw: Json
          resolution_status: string
          shot_type: string | null
          situation: string | null
          source_fixture_id: number
          source_player_id: number | null
          source_player_name: string | null
          source_shot_key: string
          source_team_id: number | null
          source_team_side: string | null
          updated_at: string
          xg: number | null
          xgot: number | null
        }
        Insert: {
          added_time?: number | null
          body_part?: string | null
          created_at?: string | null
          first_seen_at?: string
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          import_run_id?: number | null
          internal_fixture_id: number
          internal_player_id?: number | null
          internal_team_id?: number | null
          is_goal?: boolean | null
          last_seen_at?: string
          mapping_status?: string | null
          minute?: number | null
          payload_hash?: string | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          raw: Json
          resolution_status?: string
          shot_type?: string | null
          situation?: string | null
          source_fixture_id: number
          source_player_id?: number | null
          source_player_name?: string | null
          source_shot_key: string
          source_team_id?: number | null
          source_team_side?: string | null
          updated_at?: string
          xg?: number | null
          xgot?: number | null
        }
        Update: {
          added_time?: number | null
          body_part?: string | null
          created_at?: string | null
          first_seen_at?: string
          goalmouthcoordinates_x?: number | null
          goalmouthcoordinates_y?: number | null
          goalmouthcoordinates_z?: number | null
          import_run_id?: number | null
          internal_fixture_id?: number
          internal_player_id?: number | null
          internal_team_id?: number | null
          is_goal?: boolean | null
          last_seen_at?: string
          mapping_status?: string | null
          minute?: number | null
          payload_hash?: string | null
          playercoordinates_x?: number | null
          playercoordinates_y?: number | null
          raw?: Json
          resolution_status?: string
          shot_type?: string | null
          situation?: string | null
          source_fixture_id?: number
          source_player_id?: number | null
          source_player_name?: string | null
          source_shot_key?: string
          source_team_id?: number | null
          source_team_side?: string | null
          updated_at?: string
          xg?: number | null
          xgot?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sofascore_shots_staging_import_run_id_fkey"
            columns: ["import_run_id"]
            isOneToOne: false
            referencedRelation: "shotmap_import_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sofascore_shots_staging_internal_fixture_id_fkey"
            columns: ["internal_fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sofascore_shots_staging_internal_player_id_fkey"
            columns: ["internal_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sofascore_shots_staging_internal_team_id_fkey"
            columns: ["internal_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      sofascore_team_mapping: {
        Row: {
          confidence: number | null
          first_seen_at: string
          last_seen_at: string
          league_id: number
          local_team_id: number
          local_team_name: string | null
          season_id: number
          side_first_seen: string | null
          sofascore_team_id: number
          sofascore_team_name: string | null
          source_event_id: number | null
          source_fixture_id: number | null
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          first_seen_at?: string
          last_seen_at?: string
          league_id: number
          local_team_id: number
          local_team_name?: string | null
          season_id: number
          side_first_seen?: string | null
          sofascore_team_id: number
          sofascore_team_name?: string | null
          source_event_id?: number | null
          source_fixture_id?: number | null
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          first_seen_at?: string
          last_seen_at?: string
          league_id?: number
          local_team_id?: number
          local_team_name?: string | null
          season_id?: number
          side_first_seen?: string | null
          sofascore_team_id?: number
          sofascore_team_name?: string | null
          source_event_id?: number | null
          source_fixture_id?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      standings: {
        Row: {
          data: Json | null
          draw: number | null
          form: string | null
          group_id: number | null
          group_name: string | null
          goals_against: number | null
          goals_for: number | null
          id: number
          last_updated: string | null
          league_id: number | null
          lost: number | null
          played: number | null
          points: number | null
          position: number | null
          provider_standing_id: number | null
          round_id: number | null
          season_id: number | null
          stage_id: number | null
          stage_name: string | null
          standing_rule_id: number | null
          standing_rule_type_id: number | null
          team_id: number | null
          won: number | null
        }
        Insert: {
          data?: Json | null
          draw?: number | null
          form?: string | null
          group_id?: number | null
          group_name?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          lost?: number | null
          played?: number | null
          points?: number | null
          position?: number | null
          provider_standing_id?: number | null
          round_id?: number | null
          season_id?: number | null
          stage_id?: number | null
          stage_name?: string | null
          standing_rule_id?: number | null
          standing_rule_type_id?: number | null
          team_id?: number | null
          won?: number | null
        }
        Update: {
          data?: Json | null
          draw?: number | null
          form?: string | null
          group_id?: number | null
          group_name?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: number
          last_updated?: string | null
          league_id?: number | null
          lost?: number | null
          played?: number | null
          points?: number | null
          position?: number | null
          provider_standing_id?: number | null
          round_id?: number | null
          season_id?: number | null
          stage_id?: number | null
          stage_name?: string | null
          standing_rule_id?: number | null
          standing_rule_type_id?: number | null
          team_id?: number | null
          won?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "standings_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
            foreignKeyName: "standings_standing_rule_type_id_fkey"
            columns: ["standing_rule_type_id"]
            isOneToOne: false
            referencedRelation: "type"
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          text_color: string | null
        }
        Insert: {
          id?: number
          primary_color?: string | null
          secondary_color?: string | null
          text_color?: string | null
        }
        Update: {
          id?: number
          primary_color?: string | null
          secondary_color?: string | null
          text_color?: string | null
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
      team_elo: {
        Row: {
          elo: number
          games: number
          league_id: number
          season_id: number
          team_id: number
          updated_at: string
        }
        Insert: {
          elo: number
          games?: number
          league_id: number
          season_id: number
          team_id: number
          updated_at?: string
        }
        Update: {
          elo?: number
          games?: number
          league_id?: number
          season_id?: number
          team_id?: number
          updated_at?: string
        }
        Relationships: []
      }
      team_general_stats: {
        Row: {
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
          avg_cards_against: number | null
          avg_cards_for: number | null
          avg_corners_against: number | null
          avg_corners_for: number | null
          avg_fouls_against: number | null
          avg_fouls_for: number | null
          avg_goals_against: number | null
          avg_goals_against_1h: number | null
          avg_goals_against_2h: number | null
          avg_goals_for: number | null
          avg_goals_for_1h: number | null
          avg_goals_for_2h: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
          avg_cards_against?: number | null
          avg_cards_for?: number | null
          avg_corners_against?: number | null
          avg_corners_for?: number | null
          avg_fouls_against?: number | null
          avg_fouls_for?: number | null
          avg_goals_against?: number | null
          avg_goals_against_1h?: number | null
          avg_goals_against_2h?: number | null
          avg_goals_for?: number | null
          avg_goals_for_1h?: number | null
          avg_goals_for_2h?: number | null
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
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
      team_quality_stats: {
        Row: {
          bc_against: number | null
          bc_for: number | null
          league_id: number
          n: number | null
          season_id: number
          si_against: number | null
          si_for: number | null
          team_id: number
          venue: string
        }
        Insert: {
          bc_against?: number | null
          bc_for?: number | null
          league_id: number
          n?: number | null
          season_id: number
          si_against?: number | null
          si_for?: number | null
          team_id: number
          venue: string
        }
        Update: {
          bc_against?: number | null
          bc_for?: number | null
          league_id?: number
          n?: number | null
          season_id?: number
          si_against?: number | null
          si_for?: number | null
          team_id?: number
          venue?: string
        }
        Relationships: []
      }
      team_rivals: {
        Row: {
          last_updated: string
          rival_team_id: number
          team_id: number
        }
        Insert: {
          last_updated?: string
          rival_team_id: number
          team_id: number
        }
        Update: {
          last_updated?: string
          rival_team_id?: number
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_rivals_rival_team_id_fkey"
            columns: ["rival_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_rivals_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_xg_stats: {
        Row: {
          league_id: number
          n: number | null
          season_id: number
          team_id: number
          venue: string
          xg_against: number | null
          xg_for: number | null
          xgot_against: number | null
          xgot_for: number | null
        }
        Insert: {
          league_id: number
          n?: number | null
          season_id: number
          team_id: number
          venue: string
          xg_against?: number | null
          xg_for?: number | null
          xgot_against?: number | null
          xgot_for?: number | null
        }
        Update: {
          league_id?: number
          n?: number | null
          season_id?: number
          team_id?: number
          venue?: string
          xg_against?: number | null
          xg_for?: number | null
          xgot_against?: number | null
          xgot_for?: number | null
        }
        Relationships: []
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
            foreignKeyName: "teams_country_foreign"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["country_id"]
          },
          {
            foreignKeyName: "teams_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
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
    }
    Views: {
      ai_stats_opponent_role_allowed_cache: {
        Row: {
          hist_role_group: string | null
          hist_role_side: string | null
          league_id: number | null
          opponent_role_allowed: Json | null
          opponent_team_id: number | null
          refreshed_at: string | null
          season_id: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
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
        ]
      }
      home_leagues_with_colors: {
        Row: {
          background_color: string | null
          country_code: string | null
          country_continent: string | null
          country_flag: string | null
          country_id: number | null
          country_name: string | null
          current_season_name: string | null
          id: number | null
          logo: string | null
          name: string | null
        }
        Relationships: []
      }
      team_match_flow_stats: {
        Row: {
          avg_accurate_crosses_against: number | null
          avg_accurate_crosses_for: number | null
          avg_accurate_passes_against: number | null
          avg_accurate_passes_for: number | null
          avg_attacks_against: number | null
          avg_attacks_for: number | null
          avg_big_chances_against: number | null
          avg_big_chances_for: number | null
          avg_big_chances_missed_against: number | null
          avg_big_chances_missed_for: number | null
          avg_crosses_against: number | null
          avg_crosses_for: number | null
          avg_dangerous_attacks_against: number | null
          avg_dangerous_attacks_for: number | null
          avg_passes_against: number | null
          avg_passes_for: number | null
          cross_accuracy_against_pct: number | null
          cross_accuracy_for_pct: number | null
          league_id: number | null
          matches_played: number | null
          pass_accuracy_against_pct: number | null
          pass_accuracy_for_pct: number | null
          season_id: number | null
          team_id: number | null
          venue: string | null
        }
        Relationships: []
      }
      v_prediction_performance_base: {
        Row: {
          actual_win: number | null
          bet_score: number | null
          bookmaker_id: number | null
          bookmaker_name: string | null
          brier_score: number | null
          calibration_source: string | null
          closing_captured_at: string | null
          closing_minutes_to_kickoff: number | null
          closing_status: string | null
          clv_implied_prob_abs: number | null
          clv_implied_prob_rel_pct: number | null
          clv_odds_abs: number | null
          clv_odds_pct: number | null
          correlation_family: string | null
          edge: number | null
          edge_band: string | null
          emission_id: number | null
          emit_timing_band: string | null
          emitted_at: string | null
          ev_band: string | null
          expected_value: number | null
          fixture_date: string | null
          fixture_id: number | null
          handicap: number | null
          has_calibration: boolean | null
          implied_prob_at_emit: number | null
          implied_probability_closing: number | null
          league_id: number | null
          league_name: string | null
          line_key: string | null
          log_loss: number | null
          market_family: string | null
          market_key: string | null
          minutes_to_kickoff_at_emit: number | null
          model_prob_band: string | null
          odds_at_emit: number | null
          odds_band: string | null
          odds_closing: number | null
          outcome: string | null
          prob: number | null
          prob_cal: number | null
          prob_raw: number | null
          profit_per_unit: number | null
          quality_class: string | null
          selection_key: string | null
          selection_label: string | null
          settled_at: string | null
          total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_emissions_fixture_fk"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_fixture_absences: {
        Row: {
          attacking_importance_out: number | null
          fixture_id: number | null
          players_out: number | null
          suspensions_out: number | null
          team_id: number | null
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
            foreignKeyName: "sidelined_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_market_consensus_novig: {
        Row: {
          best_odd: number | null
          consensus_prob_novig: number | null
          fixture_id: number | null
          handicap: number | null
          market_id: number | null
          median_odd: number | null
          n_books: number | null
          n_quotes: number | null
          n_sel: number | null
          overround: number | null
          selection_raw: string | null
          target_sum: number | null
          total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "premium_odds_fixture_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_odds_market_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_model_performance: {
        Row: {
          avg_clv_rel_pct: number | null
          calibration_applied: boolean | null
          hit_rate: number | null
          market_key: string | null
          n_settled: number | null
          roi: number | null
          wins: number | null
        }
        Relationships: []
      }
      vw_playable_performance: {
        Row: {
          is_playable: boolean | null
          market_key: string | null
          market_status: string | null
          n_settled: number | null
          roi: number | null
          wins: number | null
        }
        Relationships: []
      }
      vw_player_importance: {
        Row: {
          apps: number | null
          assists: number | null
          goal_involvement: number | null
          goals: number | null
          minutes: number | null
          player_id: number | null
          team_id: number | null
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_match_player_team_id_fkey"
            columns: ["team_id"]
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
      vw_team_quality_stats: {
        Row: {
          bc_against: number | null
          bc_for: number | null
          league_id: number | null
          n: number | null
          season_id: number | null
          si_against: number | null
          si_for: number | null
          team_id: number | null
          venue: string | null
        }
        Relationships: []
      }
      vw_team_xg_stats: {
        Row: {
          league_id: number | null
          n: number | null
          season_id: number | null
          team_id: number | null
          venue: string | null
          xg_against: number | null
          xg_for: number | null
          xgot_against: number | null
          xgot_for: number | null
        }
        Relationships: []
      }
      vw_value_bets_playable: {
        Row: {
          calibration_applied: boolean | null
          calibration_reliability_effective: number | null
          calibration_sample_size: number | null
          calibration_source: string | null
          confidence_score: number | null
          edge: number | null
          expected_value: number | null
          fixture_id: number | null
          handicap: number | null
          id: number | null
          implied_probability: number | null
          is_playable: boolean | null
          is_winning: string | null
          lambda_away: number | null
          lambda_home: number | null
          lambda_total: number | null
          league_id: number | null
          market_id: number | null
          market_key: string | null
          market_status: string | null
          model_probability_cal: number | null
          model_probability_raw: number | null
          odd: number | null
          odd_id: number | null
          prediction_key: string | null
          selection_key: string | null
          settled_at: string | null
          total: number | null
          updated_at: string | null
        }
        Insert: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: number | null
          id?: number | null
          implied_probability?: number | null
          is_playable?: boolean | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key?: string | null
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number | null
          odd_id?: number | null
          prediction_key?: string | null
          selection_key?: string | null
          settled_at?: string | null
          total?: number | null
          updated_at?: string | null
        }
        Update: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: number | null
          id?: number | null
          implied_probability?: number | null
          is_playable?: boolean | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key?: string | null
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number | null
          odd_id?: number | null
          prediction_key?: string | null
          selection_key?: string | null
          settled_at?: string | null
          total?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_ai_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_value_bets_staked: {
        Row: {
          calibration_applied: boolean | null
          calibration_reliability_effective: number | null
          calibration_sample_size: number | null
          calibration_source: string | null
          confidence_score: number | null
          edge: number | null
          expected_value: number | null
          fixture_id: number | null
          handicap: number | null
          id: number | null
          implied_probability: number | null
          is_playable: boolean | null
          is_winning: string | null
          lambda_away: number | null
          lambda_home: number | null
          lambda_total: number | null
          league_id: number | null
          market_id: number | null
          market_key: string | null
          market_status: string | null
          model_probability_cal: number | null
          model_probability_raw: number | null
          odd: number | null
          odd_id: number | null
          prediction_key: string | null
          prob_used: number | null
          selection_key: string | null
          settled_at: string | null
          stake_fraction: number | null
          total: number | null
          updated_at: string | null
        }
        Insert: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: number | null
          id?: number | null
          implied_probability?: number | null
          is_playable?: boolean | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key?: string | null
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number | null
          odd_id?: number | null
          prediction_key?: string | null
          prob_used?: never
          selection_key?: string | null
          settled_at?: string | null
          stake_fraction?: never
          total?: number | null
          updated_at?: string | null
        }
        Update: {
          calibration_applied?: boolean | null
          calibration_reliability_effective?: number | null
          calibration_sample_size?: number | null
          calibration_source?: string | null
          confidence_score?: number | null
          edge?: number | null
          expected_value?: number | null
          fixture_id?: number | null
          handicap?: number | null
          id?: number | null
          implied_probability?: number | null
          is_playable?: boolean | null
          is_winning?: string | null
          lambda_away?: number | null
          lambda_home?: number | null
          lambda_total?: number | null
          league_id?: number | null
          market_id?: number | null
          market_key?: string | null
          market_status?: string | null
          model_probability_cal?: number | null
          model_probability_raw?: number | null
          odd?: number | null
          odd_id?: number | null
          prediction_key?: string | null
          prob_used?: never
          selection_key?: string | null
          settled_at?: string | null
          stake_fraction?: never
          total?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_ai_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "home_leagues_with_colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_value_bets_vs_consensus: {
        Row: {
          consensus_best_odd: number | null
          consensus_median_odd: number | null
          consensus_prob_novig: number | null
          edge_vs_book: number | null
          edge_vs_consensus: number | null
          fixture_id: number | null
          handicap: number | null
          id: number | null
          market_id: number | null
          market_key: string | null
          model_prob: number | null
          n_books: number | null
          odd: number | null
          selection_key: string | null
          total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_ai_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prediction_ai_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _player_stats_scope_raw: {
        Args: { p_fixture_id: number; p_scope: string }
        Returns: {
          avg_rating: number
          league_id: number
          matches_played: number
          minutes_total: number
          player_id: number
          season_id: number
          sum_accurate_passes: number
          sum_aerials_lost: number
          sum_aerials_won: number
          sum_assists: number
          sum_backward_passes: number
          sum_ball_recovery: number
          sum_clearances: number
          sum_dribble_attempts: number
          sum_dribbled_past: number
          sum_duels_lost: number
          sum_duels_won: number
          sum_fouls: number
          sum_fouls_drawn: number
          sum_goals: number
          sum_interceptions: number
          sum_key_passes: number
          sum_long_balls: number
          sum_long_balls_won: number
          sum_passes: number
          sum_passes_in_final_third: number
          sum_possession_lost: number
          sum_red_cards: number
          sum_saves: number
          sum_shots_off_target: number
          sum_shots_on_target: number
          sum_shots_total: number
          sum_successful_dribbles: number
          sum_tackles: number
          sum_tackles_won: number
          sum_total_duels: number
          sum_yellow_cards: number
          team_id: number
        }[]
      }
      apply_prediction_calibration_v2: {
        Args: {
          p_market_key: string
          p_prob_raw: number
          p_raw_model_version: string
          p_selection_key: string
        }
        Returns: {
          calibration_factor: number
          calibration_run_id: number
          calibration_sample_size: number
          calibration_source: string
          prob_bucket_high: number
          prob_bucket_low: number
          prob_cal: number
          prob_raw: number
          raw_model_version: string
        }[]
      }
      archive_match_overview_job: {
        Args: { p_msg_id: number }
        Returns: boolean
      }
      backfill_prediction_ai_from_settled_emissions: {
        Args: { p_fixture_id?: number }
        Returns: {
          prediction_ai_sniper_updated: number
          prediction_ai_updated: number
        }[]
      }
      build_prediction_selection_key: {
        Args: {
          p_direction: string
          p_line: number
          p_market_key: string
          p_meta?: Json
          p_side: string
        }
        Returns: string
      }
      build_sofascore_shot_key: {
        Args: {
          p_added_time: number
          p_body_part: string
          p_goal_x: number
          p_goal_y: number
          p_goal_z: number
          p_minute: number
          p_player_x: number
          p_player_y: number
          p_shot_type: string
          p_situation: string
          p_source_fixture_id: number
          p_source_player_id: number
          p_source_player_name: string
          p_source_team_id: number
        }
        Returns: string
      }
      bulk_load_fixtures: { Args: { p_rows: Json }; Returns: number }
      capture_emission_closing_lines_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: {
          exact_updated_rows: number
          processed_rows: number
          status_marked_rows: number
        }[]
      }
      claim_match_overview_generation: {
        Args: {
          p_claim_token: string
          p_fixture_id: number
          p_lease_seconds: number
          p_queue_message_id: number
        }
        Returns: Json
      }
      compute_team_formation: {
        Args: { p_fixture_id: number; p_team_id: number }
        Returns: string
      }
      create_claimed_match_overview_generation: {
        Args: { p_claim_token: string; p_generation: Json }
        Returns: Json
      }
      devig_proportional: { Args: { p_odds: number[] }; Returns: number[] }
      enqueue_due_match_overviews: {
        Args: { p_limit: number; p_now: string }
        Returns: number
      }
      evaluate_prediction_emission: {
        Args: {
          p_actual_value: number
          p_direction: string
          p_line: number
          p_market_key: string
          p_meta?: Json
          p_score_away: number
          p_score_home: number
          p_side: string
        }
        Returns: string
      }
      finalize_shadow_run: {
        Args: { p_errored?: boolean; p_run_id: number }
        Returns: string
      }
      fn_activate_calibration_run: { Args: { p_run_id: number }; Returns: Json }
      fn_ai_hourly_maintenance: { Args: never; Returns: Json }
      fn_ai_market_report: {
        Args: { p_days?: number; p_model?: string }
        Returns: {
          avg_clv_pct: number
          avg_edge: number
          avg_odd: number
          brier: number
          market_key: string
          n_clv: number
          n_settled: number
          roi: number
          win_rate: number
        }[]
      }
      fn_ai_stats_daily_maintenance: { Args: never; Returns: Json }
      fn_capture_feature_snapshots: {
        Args: { p_horizon?: string }
        Returns: number
      }
      fn_eval_calibration_run: {
        Args: { p_days?: number; p_model?: string; p_run_id: number }
        Returns: {
          applied_n: number
          brier_cal: number
          brier_raw: number
          n: number
          run_id: number
        }[]
      }
      fn_kelly_fraction: {
        Args: { cap?: number; frac?: number; odd: number; p: number }
        Returns: number
      }
      fn_rebuild_calibration_run: {
        Args: {
          p_bucket_width?: number
          p_lookback_days?: number
          p_min_sample?: number
          p_model?: string
        }
        Returns: Json
      }
      fn_rebuild_team_elo: {
        Args: { p_base?: number; p_hfa?: number; p_k?: number }
        Returns: number
      }
      fn_refresh_team_quality_stats: { Args: never; Returns: number }
      fn_refresh_team_xg_stats: { Args: never; Returns: number }
      fn_retire_stale_prediction_ai: {
        Args: { p_hours?: number }
        Returns: number
      }
      fn_upsert_feature_snapshot: { Args: { p_ctx: Json }; Returns: undefined }
      get_fixture_1h_goal_context: {
        Args: { p_fixture_id: number }
        Returns: {
          away_away_avg_goals_against_1h: number
          away_away_avg_goals_for_1h: number
          away_general_avg_goals_against_1h: number
          away_general_avg_goals_for_1h: number
          away_last10_away_avg_goals_against_1h: number
          away_last10_away_avg_goals_for_1h: number
          away_last5_away_avg_goals_against_1h: number
          away_last5_away_avg_goals_for_1h: number
          home_general_avg_goals_against_1h: number
          home_general_avg_goals_for_1h: number
          home_home_avg_goals_against_1h: number
          home_home_avg_goals_for_1h: number
          home_last10_home_avg_goals_against_1h: number
          home_last10_home_avg_goals_for_1h: number
          home_last5_home_avg_goals_against_1h: number
          home_last5_home_avg_goals_for_1h: number
          league_avg_goals_for_1h: number
        }[]
      }
      get_fixture_ids_for_odds: {
        Args: { p_from: string; p_limit?: number; p_to: string }
        Returns: {
          id: number
        }[]
      }
      get_fixture_value_context: {
        Args: { p_fixture_id: number }
        Returns: {
          away_away_avg_goals_against: number
          away_away_avg_goals_for: number
          away_away_avg_shots_on_target_against: number
          away_away_avg_shots_on_target_for: number
          away_away_matches: number
          away_general_avg_goals_against: number
          away_general_avg_goals_for: number
          away_general_matches: number
          away_last10_away_avg_goals_against: number
          away_last10_away_avg_goals_for: number
          away_last5_away_avg_goals_against: number
          away_last5_away_avg_goals_for: number
          away_played: number
          away_points: number
          away_team_id: number
          fixture_date: string
          fixture_id: number
          home_general_avg_goals_against: number
          home_general_avg_goals_for: number
          home_general_matches: number
          home_home_avg_goals_against: number
          home_home_avg_goals_for: number
          home_home_avg_shots_on_target_against: number
          home_home_avg_shots_on_target_for: number
          home_home_matches: number
          home_last10_home_avg_goals_against: number
          home_last10_home_avg_goals_for: number
          home_last5_home_avg_goals_against: number
          home_last5_home_avg_goals_for: number
          home_played: number
          home_points: number
          home_team_id: number
          league_avg_goals_against: number
          league_avg_goals_for: number
          league_id: number
          season_id: number
        }[]
      }
      get_fixture_value_context_v2: {
        Args: { p_fixture_id: number }
        Returns: {
          away_away_avg_goals_against: number
          away_away_avg_goals_for: number
          away_away_avg_shots_on_target_against: number
          away_away_avg_shots_on_target_for: number
          away_away_matches: number
          away_away_xg_against: number
          away_away_xg_for: number
          away_away_xg_matches: number
          away_elo: number
          away_general_avg_goals_against: number
          away_general_avg_goals_for: number
          away_general_bc_against: number
          away_general_bc_for: number
          away_general_matches: number
          away_general_si_against: number
          away_general_si_for: number
          away_general_xg_against: number
          away_general_xg_for: number
          away_general_xg_matches: number
          away_general_xgot_against: number
          away_general_xgot_for: number
          away_last10_away_avg_goals_against: number
          away_last10_away_avg_goals_for: number
          away_last5_away_avg_goals_against: number
          away_last5_away_avg_goals_for: number
          away_played: number
          away_points: number
          away_rest_days: number
          away_team_id: number
          fixture_date: string
          fixture_id: number
          home_elo: number
          home_general_avg_goals_against: number
          home_general_avg_goals_for: number
          home_general_bc_against: number
          home_general_bc_for: number
          home_general_matches: number
          home_general_si_against: number
          home_general_si_for: number
          home_general_xg_against: number
          home_general_xg_for: number
          home_general_xg_matches: number
          home_general_xgot_against: number
          home_general_xgot_for: number
          home_home_avg_goals_against: number
          home_home_avg_goals_for: number
          home_home_avg_shots_on_target_against: number
          home_home_avg_shots_on_target_for: number
          home_home_matches: number
          home_home_xg_against: number
          home_home_xg_for: number
          home_home_xg_matches: number
          home_last10_home_avg_goals_against: number
          home_last10_home_avg_goals_for: number
          home_last5_home_avg_goals_against: number
          home_last5_home_avg_goals_for: number
          home_played: number
          home_points: number
          home_rest_days: number
          home_team_id: number
          league_avg_bc_for: number
          league_avg_goals_against: number
          league_avg_goals_for: number
          league_avg_si_for: number
          league_avg_sot_against: number
          league_avg_sot_for: number
          league_avg_xg_against: number
          league_avg_xg_for: number
          league_avg_xgot_against: number
          league_avg_xgot_for: number
          league_id: number
          season_id: number
        }[]
      }
      get_league_header: {
        Args: { p_league_id: number }
        Returns: {
          league: Json
        }[]
      }
      get_league_header_for_season: {
        Args: { p_league_id: number; p_season_id?: number }
        Returns: {
          league: Json
          season_options: Json
        }[]
      }
      get_league_header_season_read_model: {
        Args: { p_league_id: number; p_season_id?: number }
        Returns: {
          league: Json
          season_options: Json
        }[]
      }
      get_league_matchday: {
        Args: {
          p_league_id: number
          p_mode?: string
          p_season_id?: number
          p_selected_round?: string
          p_window_end?: string
          p_window_start?: string
        }
        Returns: {
          default_round: string
          fixtures: Json
          rounds: Json
          selected_round: string
        }[]
      }
      get_league_matchday_v2: {
        Args: {
          p_league_id: number
          p_mode?: string
          p_now?: string
          p_round_id?: number
          p_season_id?: number | null
          p_selected_season_id?: number
          p_stage_id?: number
          p_window_end?: string
          p_window_start?: string
        }
        Returns: Json
      }
      get_league_schedule_index_v1: {
        Args: { p_league_id: number; p_season_id: number }
        Returns: Json
      }
      get_league_open_fixtures_with_odds: {
        Args: {
          p_league_id: number
          p_limit_count?: number
          p_season_id?: number
        }
        Returns: {
          away_team_id: number
          away_team_logo: string
          away_team_name: string
          date: string
          home_team_id: number
          home_team_logo: string
          home_team_name: string
          id: number
          league_id: number
          round: string
          season_id: number
          status: string
        }[]
      }
      get_league_player_statistics_dataset: {
        Args: {
          p_categories?: string[]
          p_league_id: number
          p_limit_count?: number
          p_min_matches?: number
          p_season_id?: number
        }
        Returns: {
          category_key: string
          category_sample_count: number
          country_id: number
          matches_played: number
          min_matches_blocked: boolean
          player_display_name: string
          player_id: number
          player_name: string
          player_photo_url: string
          row_rank: number
          stat_value: number
          team_id: number
          team_logo_url: string
          team_name: string
        }[]
      }
      get_league_team_cross_averages: {
        Args: { p_league_id: number; p_season_id?: number }
        Returns: {
          crosses_avg: number
          sample_matches: number
          team_id: number
          team_logo_url: string
          team_name: string
        }[]
      }
      get_match_ai_context: { Args: { p_fixture_id: number }; Returns: Json }
      get_match_header: {
        Args: { p_match_id: number }
        Returns: {
          events: Json
          match: Json
          penalty_shootout: Json
        }[]
      }
      get_match_overview: {
        Args: { p_fixture_id: number; p_locale: string }
        Returns: {
          away: Json
          content_mode: string
          data_snapshot_at: string
          fixture_id: number
          headline: string
          home: Json
          lead: string
          locale: string
          matchup: Json
          opening_evidence_ids: string[]
        }[]
      }
      get_match_overview_context: {
        Args: { p_fixture_id: number }
        Returns: Json
      }
      get_match_overview_rollout: {
        Args: never
        Returns: {
          cohort: string
          enabled: boolean
          expires_at: string
          kill_switch: boolean
          revision: number
        }[]
      }
      get_match_overview_validation_entities: { Args: never; Returns: Json }
      get_open_fixture_ids: {
        Args: { p_from: string; p_limit?: number; p_to: string }
        Returns: {
          id: number
        }[]
      }
      get_player_form_matches: {
        Args: {
          p_league_ids?: number[]
          p_limit_count?: number
          p_player_id: number
          p_scope_pairs?: Json
          p_season_id?: number
          p_team_id: number
        }
        Returns: {
          away_team_id: number
          away_team_logo: string
          away_team_name: string
          date: string
          home_team_id: number
          home_team_logo: string
          home_team_name: string
          id: number
          league_id: number
          lineup_type_id: number
          minutes_played: number
          player_team_id: number
          rating: number
          round: string
          score_away: number
          score_home: number
          season_id: number
          sidelined_category: string
          sidelined_type_id: number
          sidelined_type_name: string
          status: string
        }[]
      }
      get_player_header: {
        Args: { p_player_id: number }
        Returns: {
          competition_options: Json
          player: Json
        }[]
      }
      get_player_rank_facts: {
        Args: {
          p_filter?: string
          p_is_goalkeeper?: boolean
          p_league_id: number
          p_per90?: boolean
          p_player_id: number
          p_season_id?: number
          p_top_limit?: number
        }
        Returns: {
          direction: string
          is_goalkeeper_metric: boolean
          league_id: number
          metric_key: string
          player_id: number
          rank: number
          sample_size: number
          scope: string
          season_id: number
          value: number
        }[]
      }
      get_player_superpowers: {
        Args: { p_league_id: number; p_player_id: number; p_season_id?: number }
        Returns: {
          euro_rank: number
          euro_sample_size: number
          is_goalkeeper_metric: boolean
          league_id: number
          league_name: string
          league_rank: number
          league_sample_size: number
          metric_key: string
          player_id: number
          position_id: number
          position_name: string
          scope: string
          season_id: number
          value: number
        }[]
      }
      get_player_synopsis_summary:
        | {
            Args: {
              p_league_ids?: number[]
              p_player_id: number
              p_scope_mode?: string
              p_single_league_id?: number
              p_single_season_id?: number
            }
            Returns: {
              general_stats: Json
              missing_flags: Json
              overview: Json
              season_stats: Json
              sidelined_count: number
              used_season_fallback: boolean
            }[]
          }
        | {
            Args: {
              p_league_ids?: number[]
              p_player_id: number
              p_scope_mode?: string
              p_scope_pairs?: Json
              p_single_league_id?: number
              p_single_season_id?: number
            }
            Returns: {
              general_stats: Json
              missing_flags: Json
              overview: Json
              season_stats: Json
              sidelined_count: number
              used_season_fallback: boolean
            }[]
          }
      get_players_recent_form: {
        Args: { p_last_n?: number; p_player_ids: number[] }
        Returns: {
          fixture_date: string
          fixture_id: number
          fouls: number
          fouls_drawn: number
          is_home: boolean
          minutes_played: number
          player_id: number
          position_id: number
          red_cards: number
          tackles: number
          yellow_cards: number
        }[]
      }
      get_prediction_calibration_bucket: {
        Args: {
          p_market_key: string
          p_model_probability: number
          p_raw_model_version: string
          p_selection_key: string
        }
        Returns: {
          actual_win_rate: number
          avg_predicted_prob: number
          calibration_factor: number
          calibration_run_id: number
          is_default: boolean
          market_key: string
          prob_bucket_high: number
          prob_bucket_low: number
          raw_model_version: string
          sample_size: number
          selection_key: string
        }[]
      }
      get_prediction_calibration_bucket_v2: {
        Args: {
          p_allow_market_default?: boolean
          p_market_key: string
          p_prob_raw: number
          p_raw_model_version?: string
          p_selection_key: string
        }
        Returns: {
          actual_win_rate: number
          avg_predicted_prob: number
          balance_ratio: number
          bucket_center: number
          bucket_distance: number
          bucket_scope: string
          calibration_factor: number
          calibration_run_id: number
          is_default: boolean
          losses: number
          market_key: string
          prob_bucket_high: number
          prob_bucket_low: number
          raw_model_version: string
          sample_size: number
          selection_key: string
          wins: number
        }[]
      }
      get_prediction_correlation_family: {
        Args: { p_market_key: string }
        Returns: string
      }
      get_prediction_emission_actual_value: {
        Args: {
          p_fixture_id: number
          p_market_key: string
          p_scope?: string
          p_side?: string
        }
        Returns: number
      }
      get_prediction_fixture_player_packs: {
        Args: {
          p_fixture_id: number
          p_prior_match_limit?: number
          p_recent_match_limit?: number
        }
        Returns: {
          away_team_id: number
          candidate_source: string
          fixture_id: number
          home_team_id: number
          is_goalkeeper: boolean
          is_starter: boolean
          league_id: number
          player_id: number
          player_image_path: string
          player_name: string
          position_group: string
          prior_accurate_pass_pct: number
          prior_aerials_won_per90: number
          prior_duels_won_per90: number
          prior_fouls_drawn_per90: number
          prior_fouls_per90: number
          prior_interceptions_per90: number
          prior_key_passes_per90: number
          prior_offsides_per90: number
          prior_passes_per90: number
          prior_sample_matches: number
          prior_saves_per90: number
          prior_shots_on_target_per90: number
          prior_shots_per90: number
          prior_successful_dribbles_per90: number
          prior_tackles_per90: number
          prior_xa_per90: number
          prior_xg_per90: number
          prior_yellow_cards_per90: number
          recent_accurate_pass_pct: number
          recent_aerials_won_per90: number
          recent_duels_won_per90: number
          recent_expected_minutes: number
          recent_fouls_drawn_per90: number
          recent_fouls_per90: number
          recent_interceptions_per90: number
          recent_key_passes_per90: number
          recent_offsides_per90: number
          recent_passes_per90: number
          recent_sample_matches: number
          recent_saves_per90: number
          recent_shots_on_target_per90: number
          recent_shots_per90: number
          recent_successful_dribbles_per90: number
          recent_tackles_per90: number
          recent_xa_per90: number
          recent_xg_per90: number
          recent_yellow_cards_per90: number
          season_id: number
          team_id: number
        }[]
      }
      get_prediction_fixture_team_packs: {
        Args: { p_fixture_id: number }
        Returns: {
          away_prior_attacks: number
          away_prior_corners: number
          away_prior_crosses: number
          away_prior_dangerous_attacks: number
          away_prior_fouls: number
          away_prior_offsides: number
          away_prior_possession_pct: number
          away_prior_red_cards: number
          away_prior_sample_matches: number
          away_prior_shots: number
          away_prior_shots_on_target: number
          away_prior_tackles: number
          away_prior_xg: number
          away_prior_yellow_cards: number
          away_recent_attacks: number
          away_recent_corners: number
          away_recent_crosses: number
          away_recent_dangerous_attacks: number
          away_recent_fouls: number
          away_recent_offsides: number
          away_recent_possession_pct: number
          away_recent_red_cards: number
          away_recent_sample_matches: number
          away_recent_shots: number
          away_recent_shots_on_target: number
          away_recent_tackles: number
          away_recent_xg: number
          away_recent_yellow_cards: number
          away_referee_factor_fouls: number
          away_referee_factor_red_cards: number
          away_referee_factor_yellow_cards: number
          away_team_id: number
          fixture_date: string
          fixture_id: number
          fixture_status: string
          home_prior_attacks: number
          home_prior_corners: number
          home_prior_crosses: number
          home_prior_dangerous_attacks: number
          home_prior_fouls: number
          home_prior_offsides: number
          home_prior_possession_pct: number
          home_prior_red_cards: number
          home_prior_sample_matches: number
          home_prior_shots: number
          home_prior_shots_on_target: number
          home_prior_tackles: number
          home_prior_xg: number
          home_prior_yellow_cards: number
          home_recent_attacks: number
          home_recent_corners: number
          home_recent_crosses: number
          home_recent_dangerous_attacks: number
          home_recent_fouls: number
          home_recent_offsides: number
          home_recent_possession_pct: number
          home_recent_red_cards: number
          home_recent_sample_matches: number
          home_recent_shots: number
          home_recent_shots_on_target: number
          home_recent_tackles: number
          home_recent_xg: number
          home_recent_yellow_cards: number
          home_referee_factor_fouls: number
          home_referee_factor_red_cards: number
          home_referee_factor_yellow_cards: number
          home_team_id: number
          league_id: number
          referee_base_fouls_total: number
          referee_base_red_cards_total: number
          referee_base_yellow_cards_total: number
          referee_id: number
          referee_matches_count: number
          referee_team_adjusted_fouls_total: number
          referee_team_adjusted_red_cards_total: number
          referee_team_adjusted_yellow_cards_total: number
          season_id: number
        }[]
      }
      get_team_goal_split_avgs: {
        Args: {
          p_league_id: number
          p_limit?: number
          p_scope: string
          p_season_id: number
          p_team_id: number
        }
        Returns: {
          avg_goals_against_1h: number
          avg_goals_against_2h: number
          avg_goals_for_1h: number
          avg_goals_for_2h: number
        }[]
      }
      get_team_header: {
        Args: { p_team_id: number }
        Returns: {
          competition_options: Json
          team: Json
        }[]
      }
      get_team_ideal_formation: {
        Args: {
          p_league_ids?: number[]
          p_scope_mode?: string
          p_scope_pairs?: Json
          p_single_league_id?: number
          p_single_season_id?: number
          p_team_id: number
        }
        Returns: {
          formation: string
          formation_occurrences: number
          positions: Json
          sample_matches: number
          used_season_fallback: boolean
        }[]
      }
      get_team_overview: {
        Args: {
          p_league_ids?: number[]
          p_recent_match_limit?: number
          p_scope_mode?: string
          p_single_league_id?: number
          p_single_season_id?: number
          p_team_id: number
        }
        Returns: {
          insight_facts: Json
          leaders: Json
          performance_highlights: Json
          recent_matches: Json
          used_season_fallback: boolean
        }[]
      }
      get_team_roster:
        | {
            Args: { p_team_id: number }
            Returns: {
              coach: Json
              data_completeness: Json
              players: Json
            }[]
          }
        | {
            Args: {
              p_league_ids: number[]
              p_scope_mode: string
              p_scope_pairs: Json
              p_single_league_id: number
              p_single_season_id: number
              p_team_id: number
            }
            Returns: {
              coach: Json
              data_completeness: Json
              players: Json
            }[]
          }
      get_team_shot_heatmap_coordinates: {
        Args: {
          p_direction?: string
          p_league_ids?: number[]
          p_scope_mode?: string
          p_single_league_id?: number
          p_single_season_id?: number
          p_team_id: number
        }
        Returns: {
          fixture_id: number
          is_against: boolean
          is_goal: boolean
          league_id: number
          playercoordinates_x: number
          playercoordinates_y: number
          season_id: number
          shooting_team_id: number
          shot_id: number
          shottype: string
          used_season_fallback: boolean
          xg: number
        }[]
      }
      get_tracked_league_ids: {
        Args: never
        Returns: {
          league_id: number
        }[]
      }
      get_winai_bankroll_bets_page: {
        Args: { cursor?: string; limit_count?: number }
        Returns: Json
      }
      get_winai_dashboard_metrics: { Args: never; Returns: Json }
      get_winai_schedina_candidates: {
        Args: { limit_count?: number }
        Returns: Json
      }
      get_winai_valuebets_page: {
        Args: { cursor?: string; limit_count?: number; outcome_filter?: string }
        Returns: Json
      }
      home_search_entities: {
        Args: { limit_count?: number; search_text: string }
        Returns: {
          id: number
          image: string
          name: string
          rank: number
          team_name: string
          type: string
        }[]
      }
      home_search_normalize: { Args: { value: string }; Returns: string }
      ingest_premium_odds_payload: {
        Args: { p_payload: Json }
        Returns: number
      }
      mark_match_overview_generation_failed: {
        Args: {
          p_claim_token: string
          p_code: string
          p_continue_claim: boolean
          p_generation_id: number
          p_metadata: Json
          p_validation_summary: Json
        }
        Returns: undefined
      }
      match_overview_team_context: {
        Args: {
          p_fixture_id: number
          p_is_home: boolean
          p_league_id: number
          p_season_id: number
          p_team: Database["public"]["Tables"]["teams"]["Row"]
          p_team_id: number
        }
        Returns: Json
      }
      norm_key_name: { Args: { input: string }; Returns: string }
      norm_words: { Args: { input: string }; Returns: string }
      normalize_entity_name: { Args: { p_text: string }; Returns: string }
      normalize_percentage: { Args: { p: number }; Returns: number }
      normalize_rating: { Args: { p: number }; Returns: number }
      normalize_selection_label: { Args: { p_label: string }; Returns: string }
      publish_match_overview_generation: {
        Args: {
          p_claim_token: string
          p_content_mode: string
          p_generation_id: number
        }
        Returns: undefined
      }
      quarantine_match_overview_job: {
        Args: { p_msg_id: number; p_reason: string }
        Returns: boolean
      }
      read_match_overview_jobs: {
        Args: { p_batch_size: number; p_visibility_timeout_seconds: number }
        Returns: {
          enqueued_at: string
          message: Json
          msg_id: number
          read_ct: number
          vt: string
        }[]
      }
      rebuild_all_stats: { Args: never; Returns: string }
      rebuild_all_stats_for_league_season: {
        Args: { p_league_id: number; p_season_id: number }
        Returns: string
      }
      rebuild_player_stats_for_league_season: {
        Args: { p_league_id: number; p_season_id: number }
        Returns: number
      }
      rebuild_player_stats_for_player: {
        Args: {
          p_league_id: number
          p_player_id: number
          p_season_id: number
          p_team_id: number
        }
        Returns: undefined
      }
      rebuild_player_stats_per90_for_league_season: {
        Args: { p_league_id: number; p_season_id: number }
        Returns: number
      }
      rebuild_player_stats_per90_for_player: {
        Args: {
          p_league_id: number
          p_player_id: number
          p_season_id: number
          p_team_id: number
        }
        Returns: undefined
      }
      rebuild_prediction_calibration_buckets: {
        Args: never
        Returns: {
          rows_inserted: number
        }[]
      }
      rebuild_prediction_calibration_buckets_for_model: {
        Args: {
          p_bucket_width: number
          p_lookback_days: number
          p_min_bucket_sample: number
          p_raw_model_version: string
        }
        Returns: Json
      }
      rebuild_prediction_calibration_buckets_for_model_v2: {
        Args: {
          p_bucket_width?: number
          p_build_market_default?: boolean
          p_lookback_days?: number
          p_min_bucket_sample_default?: number
          p_min_bucket_sample_fallback?: number
          p_min_bucket_sample_specific?: number
          p_raw_model_version: string
        }
        Returns: Json
      }
      rebuild_prediction_calibration_buckets_for_model_v3: {
        Args: {
          p_archive_previous?: boolean
          p_bucket_width?: number
          p_default_min_sample?: number
          p_lookback_days?: number
          p_min_bucket_sample?: number
          p_min_wins_losses?: number
          p_raw_model_version?: string
          p_reliability_full_sample?: number
        }
        Returns: Json
      }
      rebuild_team_stats_for_league_season: {
        Args: { p_league_id: number; p_season_id: number }
        Returns: number
      }
      rebuild_team_stats_for_team: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      recompute_player_aggregates_for_player_team: {
        Args: {
          p_league_id: number
          p_player_id: number
          p_season_id: number
          p_team_id: number
        }
        Returns: undefined
      }
      recompute_team_goals_stats: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      recompute_team_stats_for_team: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      referee_results_by_league: {
        Args: { league_id: number; season_id?: number }
        Returns: {
          away_win_count: number
          away_win_pct: number
          draw_count: number
          draw_pct: number
          home_win_count: number
          home_win_pct: number
          league_away_win_pct: number
          league_draw_pct: number
          league_home_win_pct: number
          league_total_matches: number
          matches_count: number
          referee_id: number
        }[]
      }
      referees_by_league: {
        Args: { league_id: number; season_id?: number }
        Returns: {
          common_name: string
          country_id: number
          id: number
          referee_statistics: Json
        }[]
      }
      refresh_ai_stats_league_averages: { Args: never; Returns: Json }
      refresh_ai_stats_opponent_role_allowed_cache: {
        Args: never
        Returns: undefined
      }
      refresh_ai_stats_shot_zone_caches: { Args: never; Returns: Json }
      refresh_player_per90_stats: { Args: never; Returns: undefined }
      refresh_player_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      refresh_player_stats_for_fixture_ctx: {
        Args: { p_fixture_id: number; p_league_id: number; p_season_id: number }
        Returns: undefined
      }
      refresh_prediction_calibration_buckets: {
        Args: never
        Returns: undefined
      }
      refresh_referee_statistics_key: {
        Args: { p_league_id: number; p_referee_id: number; p_season_id: number }
        Returns: undefined
      }
      refresh_referee_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      refresh_referee_team_statistics_key: {
        Args: {
          p_league_id: number
          p_referee_id: number
          p_season_id: number
          p_team_id: number
        }
        Returns: undefined
      }
      refresh_standings_for_context: {
        Args: {
          p_form_matches?: number
          p_league_id: number
          p_season_id: number
        }
        Returns: undefined
      }
      refresh_standings_for_fixture: {
        Args: { p_fixture_id: number; p_form_matches?: number }
        Returns: undefined
      }
      refresh_team_away_goals_stats: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      refresh_team_goal_split_for_team: {
        Args: { p_league_id: number; p_season_id: number; p_team_id: number }
        Returns: undefined
      }
      refresh_team_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      refresh_team_stats_from_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      release_match_overview_generation_claim: {
        Args: { p_claim_token: string; p_fixture_id: number }
        Returns: boolean
      }
      reserve_match_overview_request: {
        Args: {
          p_claim_token: string
          p_daily_limit: number
          p_generation_id: number
          p_request_key: string
          p_request_kind: string
        }
        Returns: boolean
      }
      search_research_players: {
        Args: {
          avg_threshold?: number
          category?: string
          league_id: number
          limit_count?: number
          min_matches?: number
          min_no_event_matches?: number
          position_type_id?: number
          season_id?: number
        }
        Returns: {
          category_avg: number
          delay_matches: number
          delay_minutes: number
          last_away_team_id: number
          last_away_team_logo_url: string
          last_away_team_name: string
          last_fixture_date: string
          last_fixture_id: number
          last_home_team_id: number
          last_home_team_logo_url: string
          last_home_team_name: string
          last_player_team_id: number
          next_away_team_id: number
          next_away_team_logo_url: string
          next_away_team_name: string
          next_fixture_date: string
          next_fixture_id: number
          next_home_team_id: number
          next_home_team_logo_url: string
          next_home_team_name: string
          next_player_team_id: number
          player_id: number
          player_name: string
          player_photo_url: string
          previous_team_id: number
          previous_team_logo_url: string
          previous_team_name: string
          team_history: Json
          team_id: number
          team_logo_url: string
          team_name: string
        }[]
      }
      settle_prediction_emissions_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: Json
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      snapshot_production_emissions_for_run: {
        Args: { p_run_id: number }
        Returns: number
      }
      start_shadow_run: {
        Args: {
          p_fixture_id: number
          p_horizon: string
          p_kickoff: string
          p_minutes: number
          p_model: string
        }
        Returns: number
      }
      store_claimed_match_overview_localizations: {
        Args: {
          p_claim_token: string
          p_content_mode: string
          p_generation_id: number
          p_metadata: Json
          p_output: Json
          p_rejection_code: string
          p_validation_summary: Json
        }
        Returns: undefined
      }
      sync_fixture_complete: {
        Args: {
          p_events: Json
          p_fixture: Json
          p_lineups: Json
          p_match_statistics: Json
          p_player_stats: Json
          p_workflow_name?: string
        }
        Returns: Json
      }
      sync_fixture_formation: {
        Args: { p_fixture_id: number; p_team_id: number }
        Returns: undefined
      }
      sync_lineups_for_fixture: {
        Args: { p_fixture_id: number; p_rows: Json }
        Returns: undefined
      }
      sync_prediction_ai_settlement_from_emissions: {
        Args: { p_fixture_id?: number }
        Returns: number
      }
      sync_team_players: {
        Args: { p_rows: Json; p_team_id: number }
        Returns: {
          detached_rows: number
          result_team_id: number
          upserted_rows: number
        }[]
      }
      try_bigint: { Args: { p_text: string }; Returns: number }
      try_int: { Args: { p_text: string }; Returns: number }
      try_numeric: { Args: { p_text: string }; Returns: number }
      unaccent: { Args: { "": string }; Returns: string }
      update_referee_stats_from_fixture: {
        Args: { fixture_id: number }
        Returns: undefined
      }
      update_team_stats_for_fixture: {
        Args: { p_fixture_id: number }
        Returns: undefined
      }
      upsert_ai_shadow_emissions: {
        Args: { p_payload: Json; p_run_id: number; p_source_type: string }
        Returns: number
      }
      upsert_fixtures_batch: { Args: { p_rows: Json }; Returns: number }
      upsert_jsonb_rows: {
        Args: { p_conflict_cols: string[]; p_rows: Json; p_target: unknown }
        Returns: number
      }
      upsert_prediction_emissions_stats_v24: {
        Args: { p_payload: Json }
        Returns: {
          deduped_rows: number
          duplicate_rows_removed: number
          input_rows: number
          inserted_rows: number
          stale_conflict_rows_deleted: number
          updated_rows: number
        }[]
      }
      upsert_team_goal_split_columns: {
        Args: {
          p_league_id: number
          p_limit?: number
          p_scope: string
          p_season_id: number
          p_table_name: string
          p_team_id: number
        }
        Returns: undefined
      }
      winai_normalize_outcome: { Args: { raw_value: string }; Returns: string }
      winai_prediction_basis_at: {
        Args: { p_fallback?: string; p_fixture_id: number }
        Returns: string
      }
      winai_resolve_calibration_run_id: {
        Args: { p_fallback?: string; p_fixture_id: number }
        Returns: number
      }
      winai_resolve_kelly_fraction: {
        Args: { p_odd: number; p_probability: number }
        Returns: number
      }
      winai_resolve_model_probability: {
        Args: { p_edge?: number; p_expected_value?: number; p_odd: number }
        Returns: number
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
