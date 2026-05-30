import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './cartSlice';
import archiveReducer from './archiveSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,

archive: archiveReducer,
  },
});
