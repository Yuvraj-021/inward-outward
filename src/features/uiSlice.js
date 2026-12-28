import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'ui',
  initialState: {
    active: 'dashboard',
    notice: '',
    selectedLetterId: null,
  },
  reducers: {
    setActive: (state, action) => {
      state.active = action.payload;
    },
    setNotice: (state, action) => {
      state.notice = action.payload;
    },
    setSelectedLetterId: (state, action) => {
      state.selectedLetterId = action.payload;
    },
  },
});

export const { setActive, setNotice, setSelectedLetterId } = slice.actions;
export default slice.reducer;
