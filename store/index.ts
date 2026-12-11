import { configureStore } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import createSagaMiddleware from "redux-saga";

import authReducer from "./slices/authSlice";
import keyReducer from "./slices/keySlice";
import keyMovementReducer from "./slices/keyMovementSlice";
import commonReducer from "./slices/commonSlice";
import userReducer from "./slices/userSlice";
import permissionReducer from "./slices/permissionSlice";
import screenReducer from "./slices/screenSlice";
import PrinterReducer from "./slices/printerSlice";
import rootSaga from "./sagas/rootSaga";

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: {
    auth: authReducer,
    keys: keyReducer,
    keyMovements: keyMovementReducer,
    common: commonReducer,
    users: userReducer,
    permissions: permissionReducer,
    screens: screenReducer,
    printers: PrinterReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
      sagaMiddleware
    ),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;