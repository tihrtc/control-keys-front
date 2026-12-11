import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { ScreenMenuNode, ScreenModuleGroup } from "@/types/screen";

export interface ScreenState {
  myMenuTree: ScreenMenuNode[];
  allowedRoutes: string[];
  screenCatalog: ScreenModuleGroup[];
  loadingMenu: boolean;
  loadingCatalog: boolean;
  error: string | null;
}

function flattenRoutes(nodes: ScreenMenuNode[]): string[] {
  const routes: string[] = [];
  for (const node of nodes) {
    routes.push(node.route);
    if (node.children?.length) {
      routes.push(...flattenRoutes(node.children));
    }
  }
  return routes;
}

const initialState: ScreenState = {
  myMenuTree: [],
  allowedRoutes: [],
  screenCatalog: [],
  loadingMenu: false,
  loadingCatalog: false,
  error: null,
};

const screenSlice = createSlice({
  name: "screens",
  initialState,
  reducers: {
    fetchMyScreensRequest(state) {
      state.loadingMenu = true;
      state.error = null;
    },
    fetchMyScreensSuccess(state, action: PayloadAction<ScreenMenuNode[]>) {
      state.loadingMenu = false;
      state.myMenuTree = action.payload;
      state.allowedRoutes = flattenRoutes(action.payload);
    },
    fetchMyScreensFailure(state, action: PayloadAction<string>) {
      state.loadingMenu = false;
      state.error = action.payload;
    },

    fetchScreenCatalogRequest(state) {
      state.loadingCatalog = true;
      state.error = null;
    },
    fetchScreenCatalogSuccess(
      state,
      action: PayloadAction<ScreenModuleGroup[]>
    ) {
      state.loadingCatalog = false;
      state.screenCatalog = action.payload;
    },
    fetchScreenCatalogFailure(state, action: PayloadAction<string>) {
      state.loadingCatalog = false;
      state.error = action.payload;
    },

    clearScreensState(state) {
      state.myMenuTree = [];
      state.allowedRoutes = [];
      state.loadingMenu = false;
      state.error = null;
    },
  },
});

export const {
  fetchMyScreensRequest,
  fetchMyScreensSuccess,
  fetchMyScreensFailure,
  fetchScreenCatalogRequest,
  fetchScreenCatalogSuccess,
  fetchScreenCatalogFailure,
  clearScreensState,
} = screenSlice.actions;

export default screenSlice.reducer;