export function tripsReducer(state, action) {
  switch (action.type) {
    case "ADD_TRIP":
      return [
        ...state,
        { ...action.trip, expenses: action.trip.expenses || [] },
      ];
    case "DELETE_TRIP":
      return state.filter((trip) => trip.id !== action.tripId);
    case "ADD_EXPENSE":
      return state.map((trip) =>
        trip.id === action.tripId
          ? { ...trip, expenses: [...trip.expenses, action.expense] }
          : trip,
      );
    case "UPDATE_EXPENSE":
      return state.map((trip) =>
        trip.id === action.tripId
          ? {
              ...trip,
              expenses: trip.expenses.map((e) =>
                e.id === action.expense.id ? action.expense : e,
              ),
            }
          : trip,
      );
    case "DELETE_EXPENSE":
      return state.map((trip) =>
        trip.id === action.tripId
          ? {
              ...trip,
              expenses: trip.expenses.filter((e) => e.id !== action.expenseId),
            }
          : trip,
      );
    default:
      return state;
  }
}
