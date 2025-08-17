import { auth } from '@clerk/nextjs/server';

const allowedIds = [
    "user_2tkwj35bdbH40h2DON7XRVXTwLl"
]

export const getIsAdmin = async () => {
    const {userId} = await auth();

    if(!userId) {
        return false
    }

    return allowedIds.indexOf(userId) !== -1
}