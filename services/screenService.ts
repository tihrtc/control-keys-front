import { api } from "@/lib/api";
import {
  ScreenMenuNode,
  ScreenModuleGroup,
  UserEffectiveScreens,
} from "@/types/screen";

export const screenService = {
  async getMyScreens(): Promise<ScreenMenuNode[]> {
    const response = await api.get("/screens/me");
    return response.data?.data ?? [];
  },

  async listAllGrouped(includeInactive = false): Promise<ScreenModuleGroup[]> {
    const response = await api.get("/screens", {
      params: { include_inactive: includeInactive },
    });
    return response.data?.data ?? [];
  },

  async getRoleScreens(rolePublicId: string): Promise<string[]> {
    const response = await api.get(`/screens/roles/${rolePublicId}`);
    return response.data?.data ?? [];
  },

  async updateRoleScreens(
    rolePublicId: string,
    screenCodes: string[]
  ): Promise<string[]> {
    const response = await api.put(`/screens/roles/${rolePublicId}`, {
      data: { screen_codes: screenCodes },
    });
    return response.data?.data ?? [];
  },

  async getUserScreens(userPublicId: string): Promise<UserEffectiveScreens> {
    const response = await api.get(`/screens/users/${userPublicId}`);
    return response.data?.data;
  },

  async updateUserScreens(
    userPublicId: string,
    allowScreens: string[],
    denyScreens: string[]
  ): Promise<UserEffectiveScreens> {
    const response = await api.put(`/screens/users/${userPublicId}`, {
      data: {
        allow_screens: allowScreens,
        deny_screens: denyScreens,
      },
    });
    return response.data?.data;
  },
};