/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
import type { User } from '../types/entities'

/** The name a person goes by on a page: the one they chose, else their username, else their email. */
export const nameOfUser = (user: User) => user.display_name || user.username || user.name || user.email
