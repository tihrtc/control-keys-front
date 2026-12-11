export interface ScreenMenuNode {
  public_id: string;
  code: string;
  name: string;
  route: string;
  icon: string | null;
  module: string;
  sort_order: number;
  is_visible: boolean;
  permission_code: string | null;
  children: ScreenMenuNode[];
}

export interface ScreenItem {
  public_id: string;
  code: string;
  name: string;
  route: string;
  icon: string | null;
  module: string;
  sort_order: number;
  is_visible: boolean;
  parent_public_id: string | null;
  permission_code: string | null;
  status_public_id: string | null;
  status_code: string | null;
  status_name: string | null;
  status_color: string | null;
  created_at: string | null;
}

export interface ScreenModuleGroup {
  module: string;
  module_label: string;
  screens: ScreenItem[];
}

export interface UserEffectiveScreens {
  user_public_id: string;
  role_screen_codes: string[];
  allow_screens: string[];
  deny_screens: string[];
  effective_screen_codes: string[];
  menu_tree: ScreenMenuNode[];
}