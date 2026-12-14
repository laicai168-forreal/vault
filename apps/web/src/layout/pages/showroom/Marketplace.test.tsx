import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Marketplace from './Marketplace';
import {listShowroomFeed, listShowroomPosts} from '../../../api/showroomApi';

let mockAuthenticated = false;
jest.mock('react-redux', () => ({useSelector: (selector: any) => selector({auth: {isAuthenticated: mockAuthenticated}, user: {currentUser: null}})}));
jest.mock('../../../api/showroomApi', () => ({listShowroomFeed: jest.fn(), listShowroomPosts: jest.fn()}));
beforeEach(() => {
    jest.clearAllMocks();
    (listShowroomFeed as jest.Mock).mockResolvedValue({items: []});
    (listShowroomPosts as jest.Mock).mockResolvedValue({items: []});
});

test.each([false, true])('filters apply together and preserve item search (signed in: %s)', async authenticated => {
    mockAuthenticated = authenticated;
    render(<MemoryRouter initialEntries={['/marketplace?keyword=Porsche&minPrice=999&sellingStatus=sold']}><Marketplace/></MemoryRouter>);
    const request = (authenticated ? listShowroomFeed : listShowroomPosts) as jest.Mock;
    const latest = () => request.mock.calls[request.mock.calls.length - 1][authenticated ? 1 : 0];
    await waitFor(() => expect(request).toHaveBeenCalled());
    expect(screen.queryByRole('button', {name: 'Filters'})).not.toBeInTheDocument();
    expect(screen.getByRole('button', {name: 'Available & pending'})).toHaveAttribute('aria-pressed', 'true');
    expect(latest()).not.toHaveProperty('minPrice');
    expect(latest().sellingStatus).toBeUndefined();
    fireEvent.click(screen.getByRole('button', {name: 'Shipping available'}));
    await waitFor(() => expect(latest()).toEqual(expect.objectContaining({keyword: 'Porsche', shippingSupported: true})));
    fireEvent.click(screen.getByRole('button', {name: 'Pending / held'}));
    await waitFor(() => expect(latest()).toEqual(expect.objectContaining({keyword: 'Porsche', shippingSupported: true, sellingStatus: 'pending'})));
    fireEvent.click(screen.getByRole('button', {name: 'Available'}));
    await waitFor(() => expect(latest().sellingStatus).toBe('available'));
    fireEvent.click(screen.getByRole('button', {name: 'All listings'}));
    await waitFor(() => expect(latest().shippingSupported).toBeUndefined());
    expect(latest().sellingStatus).toBe('available');
    expect(latest().keyword).toBe('Porsche');
});
