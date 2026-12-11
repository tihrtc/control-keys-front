import { all, fork } from "redux-saga/effects";
import { authSaga } from "./authSaga";
import { keySaga } from "./keySaga";
import { keyMovementSaga } from "./keyMovementSaga";
import { commonSaga } from "./commonSaga";
import { userSaga } from "./userSaga";
import { permissionSaga } from "./permissionSaga";
import { screenSaga } from "./screenSaga";
import { printerSaga } from "./printerSaga";

export default function* rootSaga() {
  yield all([
    fork(authSaga),
    fork(keySaga),
    fork(keyMovementSaga),
    fork(commonSaga),
    fork(userSaga),
    fork(permissionSaga),
    fork(screenSaga),
    fork(printerSaga),
  ]);
}